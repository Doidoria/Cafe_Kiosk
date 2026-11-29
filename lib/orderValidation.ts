import type { CartItem, CartOptions, Menu, OrderRequestItem } from "../types";
import { MAX_QUANTITY, MAX_SHOT, calcOptionPrice } from "./pricing";

export const MAX_BODY_BYTES = 10_000;
export const MAX_ITEMS = 30;

/** HTTP 상태 코드를 함께 가지는 주문 검증 오류 */
export class OrderError extends Error {
  constructor(message: string, public status: number) {
    super(message);
    this.name = "OrderError";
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

/** 요청 본문(문자열)을 검증해 주문 항목으로 바꾼다. 가격 필드는 받지 않는다 */
export function parseOrderRequest(text: string): OrderRequestItem[] {
  if (text.length > MAX_BODY_BYTES) throw new OrderError("요청이 너무 큽니다.", 413);

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    throw new OrderError("요청 형식이 올바르지 않습니다.", 400);
  }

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

/** 클라이언트 가격은 쓰지 않고 DB의 메뉴 가격 + 옵션 가격으로 주문 항목과 합계를 다시 계산한다 */
export function buildOrderItems(requested: OrderRequestItem[], menus: Map<string, Menu>) {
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
  return { items, totalPrice };
}
