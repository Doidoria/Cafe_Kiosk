import { describe, expect, it } from "vitest";
import { SHOT_PRICE, SIZE_UP_PRICE, calcOptionPrice } from "../../lib/pricing";

describe("calcOptionPrice", () => {
  it("옵션이 없는 메뉴(디저트)는 추가 금액이 없다", () => {
    expect(calcOptionPrice(undefined)).toBe(0);
  });

  it("Regular에 샷 추가가 없으면 추가 금액이 없다", () => {
    expect(calcOptionPrice({ temperature: "ICE", size: "Regular", shot: 0 })).toBe(0);
  });

  it("사이즈업과 샷 추가 금액을 더한다", () => {
    expect(calcOptionPrice({ temperature: "HOT", size: "Large", shot: 2 })).toBe(SIZE_UP_PRICE + SHOT_PRICE * 2);
  });
});
