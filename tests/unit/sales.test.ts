import { describe, expect, it, vi } from "vitest";

// Firestore 연결 없이 순수 함수만 테스트
vi.mock("../../app/firebase", () => ({ db: {} }));

const { fillMissingDays, getRecentDateKeys, summarize } = await import("../../lib/sales");

describe("getRecentDateKeys", () => {
  it("한국 시간 기준으로 오늘을 포함한 최근 날짜를 오래된 순서로 만든다", () => {
    // 2026-11-29 00:30 KST = 2026-11-28 15:30 UTC
    const keys = getRecentDateKeys(3, new Date("2026-11-28T15:30:00Z"));
    expect(keys).toEqual(["2026-11-27", "2026-11-28", "2026-11-29"]);
  });
});

describe("fillMissingDays / summarize", () => {
  const keys = ["2026-11-27", "2026-11-28", "2026-11-29"];
  const records = fillMissingDays(
    [
      { date: "2026-11-27", revenue: 10000, orderCount: 3, itemCounts: { 아메리카노: 4, 크로플: 1 } },
      { date: "2026-11-29", revenue: 20000, orderCount: 5, itemCounts: { 아메리카노: 2, 에이드: 3 } },
    ],
    keys
  );

  it("기록이 없는 날은 0으로 채운다", () => {
    expect(records.map((r) => r.revenue)).toEqual([10000, 0, 20000]);
  });

  it("기간 합계와 영업일 평균, 인기 메뉴를 계산한다", () => {
    const summary = summarize(records);
    expect(summary.revenue).toBe(30000);
    expect(summary.orderCount).toBe(8);
    expect(summary.averageRevenue).toBe(15000);
    expect(summary.topItems[0]).toEqual(["아메리카노", 6]);
  });
});
