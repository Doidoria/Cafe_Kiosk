import type { NextRequest } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminDb } from "../../../lib/server/firebaseAdmin";
import { isRateLimited } from "../../../lib/server/rateLimit";
import { getDateKey, getTimeLabel } from "../../../lib/date";
import { OrderError, buildOrderItems, parseOrderRequest } from "../../../lib/orderValidation";
import type { Menu, OrderResponse } from "../../../types";

const RATE_LIMIT = 10; // IP당 1분에 10건
const RATE_WINDOW_MS = 60_000;

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (isRateLimited(ip, RATE_LIMIT, RATE_WINDOW_MS)) {
    return Response.json({ message: "주문 요청이 너무 많습니다. 잠시 후 다시 시도해 주세요." }, { status: 429 });
  }

  try {
    const requested = parseOrderRequest(await request.text());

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

      const { items, totalPrice } = buildOrderItems(requested, menus);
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
