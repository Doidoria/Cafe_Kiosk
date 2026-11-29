import { collection, getDocs, orderBy, query, where } from "firebase/firestore";
import { db } from "../app/firebase";
import type { DailySales } from "../types";
import { getDateKey } from "./date";

const DAY_MS = 24 * 60 * 60 * 1000;

/** 오늘을 포함한 최근 days일의 날짜 키(오래된 날짜부터) */
export function getRecentDateKeys(days: number, today: Date = new Date()): string[] {
  return Array.from({ length: days }, (_, i) => getDateKey(new Date(today.getTime() - (days - 1 - i) * DAY_MS)));
}

/** 마감 기록이 없는 날은 0으로 채워서 그래프의 날짜 간격이 비지 않게 한다 */
export function fillMissingDays(records: DailySales[], dateKeys: string[]): DailySales[] {
  const byDate = new Map(records.map((r) => [r.date, r]));
  return dateKeys.map((date) => byDate.get(date) ?? { date, revenue: 0, orderCount: 0, itemCounts: {} });
}

export function summarize(records: DailySales[], topN = 5) {
  const revenue = records.reduce((sum, r) => sum + r.revenue, 0);
  const orderCount = records.reduce((sum, r) => sum + r.orderCount, 0);
  const salesDays = records.filter((r) => r.orderCount > 0).length;

  const itemTotals: Record<string, number> = {};
  records.forEach((r) => {
    Object.entries(r.itemCounts ?? {}).forEach(([name, qty]) => {
      itemTotals[name] = (itemTotals[name] ?? 0) + qty;
    });
  });
  const topItems = Object.entries(itemTotals).sort((a, b) => b[1] - a[1]).slice(0, topN);

  return {
    revenue,
    orderCount,
    averageRevenue: salesDays > 0 ? Math.round(revenue / salesDays) : 0,
    topItems,
  };
}

/** daily_sales는 하루 문서 1개라 조회 비용이 기간 일수만큼만 든다 */
export async function fetchDailySales(days: number): Promise<DailySales[]> {
  const dateKeys = getRecentDateKeys(days);
  const snapshot = await getDocs(
    query(collection(db, "daily_sales"), where("date", ">=", dateKeys[0]), orderBy("date", "asc"))
  );
  const records = snapshot.docs.map((d) => d.data() as DailySales);
  return fillMissingDays(records, dateKeys);
}
