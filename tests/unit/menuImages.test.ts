import { describe, expect, it } from "vitest";
import { isValidImageUrl } from "../../lib/menuImages";

describe("isValidImageUrl", () => {
  it.each([
    ["/menus/signature-americano.png", true],
    ["https://example.com/a.png", true],
    ["http://example.com/a.png", false],
    ["/etc/passwd", false],
    ["javascript:alert(1)", false],
    ["", false],
  ])("%s → %s", (src, expected) => {
    expect(isValidImageUrl(src)).toBe(expected);
  });
});
