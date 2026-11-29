import { beforeEach, describe, expect, it } from "vitest";
import { useCartStore } from "../../store/useCartStore";
import { MAX_QUANTITY } from "../../lib/pricing";
import type { CartItem } from "../../types";

const americano: CartItem = {
  cartItemId: "m1-ICE-Regular-0",
  id: "m1",
  name: "아메리카노",
  price: 2000,
  quantity: 1,
  options: { temperature: "ICE", size: "Regular", shot: 0 },
};

const store = () => useCartStore.getState();

describe("useCartStore", () => {
  beforeEach(() => store().clearCart());

  it("같은 옵션의 메뉴는 한 줄로 합쳐 수량만 늘린다", () => {
    store().addToCart(americano);
    store().addToCart({ ...americano, quantity: 2 });
    expect(store().cart).toHaveLength(1);
    expect(store().cart[0].quantity).toBe(3);
    expect(store().totalPrice).toBe(6000);
  });

  it("옵션이 다르면 별도 항목으로 담는다", () => {
    store().addToCart(americano);
    store().addToCart({ ...americano, cartItemId: "m1-HOT-Regular-0", options: { temperature: "HOT", size: "Regular", shot: 0 } });
    expect(store().cart).toHaveLength(2);
  });

  it("기존 항목 객체를 직접 수정하지 않는다 (불변성)", () => {
    store().addToCart(americano);
    const before = store().cart[0];
    store().addToCart(americano);
    expect(before.quantity).toBe(1);
    expect(store().cart[0]).not.toBe(before);
  });

  it("수량은 1 아래로 내려가지 않고 최대 수량을 넘지 않는다", () => {
    store().addToCart(americano);
    store().updateQuantity(americano.cartItemId, -5);
    expect(store().cart[0].quantity).toBe(1);
    store().updateQuantity(americano.cartItemId, 100);
    expect(store().cart[0].quantity).toBe(MAX_QUANTITY);
  });

  it("삭제하면 합계도 다시 계산한다", () => {
    store().addToCart(americano);
    store().removeFromCart(americano.cartItemId);
    expect(store().cart).toHaveLength(0);
    expect(store().totalPrice).toBe(0);
  });
});
