import type { NextRequest } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminDb } from "../../../lib/server/firebaseAdmin";
import { isRateLimited } from "../../../lib/server/rateLimit";
import { getDateKey, getTimeLabel } from "../../../lib/date";
import { MAX_QUANTITY, MAX_SHOT, calcOptionPrice } from "../../../lib/pricing";
import type { CartItem, CartOptions, Menu, OrderRequestItem, OrderResponse } from "../../../types";

const MAX_BODY_BYTES = 10_000;
const MAX_ITEMS = 30;
const RATE_LIMIT = 10; // IP당 1분에 10건
const RATE_WINDOW_MS = 60_000;

class OrderError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

const isInt = (v: unknown, min: number, max: number): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;

function parseOptions(raw: unknown): CartOptions | undefined {
  if (raw === undefined) return undefined;
  if (typeof raw !== "object" || raw === null) throw new OrderError("옵션 형식이 올바르지 않습니다.", 400);
  const { temperature, size, shot } = raw as Record<string, unknown>;
  if (temperature !== "HOT" && temperature !== "ICE") throw new OrderError("온도 옵션이 올바르지 않습니다.", 400);
  if (size !== "Regular" && size !== "Large") throw new OrderError("사이즈 옵션이 올바르지 않습니다.", 400);
  if (!isInt(shot, 0, MAX_SHOT)) throw new OrderError("샷 옵션이 올바르지 않습니다.", 400);
  return { temperature, size, shot };
}

function parseItems(body: unknown): OrderRequestItem[] {
  const items = (body as { items?: unknown })?.items;
  if (!Array.isArray(items) || items.length === 0 || items.length > MAX_ITEMS) {
    throw new OrderError("주문 항목이 올바르지 않습니다.", 400);
  }
  return items.map((raw) => {
    const { menuId, quantity, options } = (raw ?? {}) as Record<string, unknown>;
    if (typeof menuId !== "string" || menuId.length === 0 || menuId.length > 100) {
      throw new OrderError("메뉴 정보가 올바르지 않습니다.", 400);
    }
    if (!isInt(quantity, 1, MAX_QUANTITY)) throw new OrderError("수량이 올바르지 않습니다.", 400);
    return { menuId, quantity, options: parseOptions(options) };
  });
}

/** 메뉴 종류에 맞지 않는 옵션(디저트 옵션, 커피 외 샷 추가)을 거른다 */
function validateOptionsForMenu(menu: Menu, options?: CartOptions) {
  const isDessert = menu.category === "dessert";
  if (isDessert && options) throw new OrderError(`${menu.name}에는 옵션을 선택할 수 없습니다.`, 400);
  if (!isDessert && !options) throw new OrderError(`${menu.name}의 옵션을 선택해 주세요.`, 400);
  if (options && options.shot > 0 && menu.category !== "coffee") {
    throw new OrderError(`${menu.name}에는 샷을 추가할 수 없습니다.`, 400);
  }
}

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (isRateLimited(ip, RATE_LIMIT, RATE_WINDOW_MS)) {
    return Response.json({ message: "주문 요청이 너무 많습니다. 잠시 후 다시 시도해 주세요." }, { status: 429 });
  }

  try {
    const text = await request.text();
    if (text.length > MAX_BODY_BYTES) throw new OrderError("요청이 너무 큽니다.", 413);

    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      throw new OrderError("요청 형식이 올바르지 않습니다.", 400);
    }
    const requested = parseItems(body);

    const db = getAdminDb();
    const now = new Date();
    const dateKey = getDateKey(now);
    const counterRef = db.collection("cafe_counters").doc(dateKey);
    const orderRef = db.collection("cafe_orders").doc();
    const displayRef = db.collection("cafe_display").doc(dateKey);
    const menuIds = [...new Set(requested.map((i) => i.menuId))];

    const result = await db.runTransaction<OrderResponse>(async (tx) => {
      // 트랜잭션에서는 읽기를 모두 끝낸 뒤 쓰기를 해야 한다
      const menuSnaps = await tx.getAll(...menuIds.map((id) => db.collection("cafe_menus").doc(id)));
      const counterSnap = await tx.get(counterRef);

      const menus = new Map<string, Menu>();
      menuSnaps.forEach((snap) => {
        if (snap.exists) menus.set(snap.id, { id: snap.id, ...snap.data() } as Menu);
      });

      // 가격은 클라이언트 값을 쓰지 않고 DB의 메뉴 가격 + 옵션 가격으로 다시 계산
      const items: CartItem[] = requested.map(({ menuId, quantity, options }) => {
        const menu = menus.get(menuId);
        if (!menu) throw new OrderError("판매하지 않는 메뉴가 포함되어 있습니다.", 409);
        if (menu.isSoldOut) throw new OrderError(`${menu.name}은(는) 품절되었습니다.`, 409);
        validateOptionsForMenu(menu, options);

        const item: CartItem = {
          cartItemId: options ? `${menu.id}-${options.temperature}-${options.size}-${options.shot}` : `${menu.id}-default`,
          id: menu.id,
          name: menu.name,
          price: menu.price + calcOptionPrice(options),
          quantity,
        };
        if (options) item.options = options;
        return item;
      });

      const totalPrice = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
      const orderNumber = (counterSnap.exists ? (counterSnap.get("count") as number) : 0) + 1;

      tx.set(counterRef, { count: orderNumber });
      // 접수된 주문은 픽업 안내 화면의 '준비 중'에 바로 표시
      tx.set(displayRef, { date: dateKey, preparing: FieldValue.arrayUnion(orderNumber) }, { merge: true });
      tx.set(orderRef, {
        orderNumber,
        items,
        totalPrice,
        status: "waiting",
        createdAt: now.toISOString(),
        date: dateKey,
        time: getTimeLabel(now),
      });

      return { orderNumber, totalPrice };
    });

    return Response.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof OrderError) {
      return Response.json({ message: error.message }, { status: error.status });
    }
    console.error("[POST /api/orders]", error);
    return Response.json({ message: "주문 처리 중 문제가 발생했습니다." }, { status: 500 });
  }
}
