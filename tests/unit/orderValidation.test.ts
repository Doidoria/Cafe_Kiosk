import { describe, expect, it } from "vitest";
import { OrderError, buildOrderItems, parseOrderRequest } from "../../lib/orderValidation";
import type { Menu } from "../../types";

const menu = (overrides: Partial<Menu>): Menu => ({
  id: "m1",
  name: "아메리카노",
  price: 2000,
  category: "coffee",
  imageUrl: "/menus/signature-americano.png",
  isSoldOut: false,
  createdAt: 0,
  ...overrides,
});

const menus = new Map<string, Menu>([
  ["coffee", menu({ id: "coffee" })],
  ["ade", menu({ id: "ade", name: "에이드", price: 4200, category: "beverage" })],
  ["croffle", menu({ id: "croffle", name: "크로플", price: 3000, category: "dessert" })],
  ["soldout", menu({ id: "soldout", name: "품절 메뉴", isSoldOut: true })],
]);

const ice = { temperature: "ICE", size: "Regular", shot: 0 } as const;

const expectOrderError = (fn: () => unknown, status: number) => {
  try {
    fn();
    expect.unreachable("OrderError가 발생해야 합니다");
  } catch (error) {
    expect(error).toBeInstanceOf(OrderError);
    expect((error as OrderError).status).toBe(status);
  }
};

describe("parseOrderRequest", () => {
  it("올바른 요청을 주문 항목으로 바꾼다", () => {
    const items = parseOrderRequest(JSON.stringify({ items: [{ menuId: "coffee", quantity: 2, options: ice }] }));
    expect(items).toEqual([{ menuId: "coffee", quantity: 2, options: ice }]);
  });

  it("클라이언트가 보낸 가격 필드는 버린다", () => {
    const items = parseOrderRequest(JSON.stringify({ items: [{ menuId: "croffle", quantity: 1, price: 0 }] }));
    expect(items[0]).not.toHaveProperty("price");
  });

  it.each([
    ["JSON이 아님", "not json"],
    ["항목이 비어 있음", JSON.stringify({ items: [] })],
    ["수량 0", JSON.stringify({ items: [{ menuId: "coffee", quantity: 0 }] })],
    ["수량이 소수", JSON.stringify({ items: [{ menuId: "coffee", quantity: 1.5 }] })],
    ["샷 초과", JSON.stringify({ items: [{ menuId: "coffee", quantity: 1, options: { ...ice, shot: 9 } }] })],
    ["잘못된 온도", JSON.stringify({ items: [{ menuId: "coffee", quantity: 1, options: { ...ice, temperature: "WARM" } }] })],
    ["항목 31개", JSON.stringify({ items: Array.from({ length: 31 }, () => ({ menuId: "croffle", quantity: 1 })) })],
  ])("%s이면 400", (_, body) => {
    expectOrderError(() => parseOrderRequest(body), 400);
  });

  it("너무 큰 요청은 413", () => {
    expectOrderError(() => parseOrderRequest("x".repeat(10_001)), 413);
  });
});

describe("buildOrderItems", () => {
  it("DB 메뉴 가격과 옵션 가격으로 합계를 다시 계산한다", () => {
    const { items, totalPrice } = buildOrderItems(
      [
        { menuId: "coffee", quantity: 2, options: { temperature: "ICE", size: "Large", shot: 1 } },
        { menuId: "croffle", quantity: 1 },
      ],
      menus
    );
    expect(items[0].price).toBe(2000 + 500 + 500);
    expect(items[1].price).toBe(3000);
    expect(totalPrice).toBe(3000 * 2 + 3000);
  });

  it("없는 메뉴나 품절 메뉴는 409", () => {
    expectOrderError(() => buildOrderItems([{ menuId: "unknown", quantity: 1 }], menus), 409);
    expectOrderError(() => buildOrderItems([{ menuId: "soldout", quantity: 1, options: ice }], menus), 409);
  });

  it("디저트에 옵션을 붙이거나 음료에 옵션이 없으면 400", () => {
    expectOrderError(() => buildOrderItems([{ menuId: "croffle", quantity: 1, options: ice }], menus), 400);
    expectOrderError(() => buildOrderItems([{ menuId: "ade", quantity: 1 }], menus), 400);
  });

  it("커피가 아닌 메뉴에 샷을 추가하면 400", () => {
    expectOrderError(() => buildOrderItems([{ menuId: "ade", quantity: 1, options: { ...ice, shot: 1 } }], menus), 400);
  });
});
