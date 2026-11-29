import {
  collection, doc, getDocs, increment, query, runTransaction, updateDoc, where, writeBatch,
} from "firebase/firestore";
import { db } from "../app/firebase";
import type { CartItem, Order } from "../types";
import { getDateKey, getTimeLabel } from "./date";

const BATCH_LIMIT = 450; // Firestore 배치 한도(500)보다 여유 있게

/**
 * 날짜별 카운터를 트랜잭션으로 올리면서 주문을 생성한다.
 * 개수를 세서 +1 하는 방식은 동시 주문 시 번호가 겹치기 때문.
 */
export async function createOrder(items: CartItem[], totalPrice: number): Promise<number> {
  const now = new Date();
  const dateKey = getDateKey(now);
  const counterRef = doc(db, "cafe_counters", dateKey);
  const orderRef = doc(collection(db, "cafe_orders"));

  return runTransaction(db, async (tx) => {
    const snap = await tx.get(counterRef);
    const next = (snap.exists() ? (snap.data().count as number) : 0) + 1;
    tx.set(counterRef, { count: next });
    tx.set(orderRef, {
      orderNumber: next,
      items,
      totalPrice,
      status: "waiting",
      createdAt: now.toISOString(),
      date: dateKey,
      time: getTimeLabel(now),
    });
    return next;
  });
}

export async function completeOrder(orderId: string): Promise<void> {
  await updateDoc(doc(db, "cafe_orders", orderId), { status: "completed" });
}

/**
 * 완료된 주문을 날짜별로 daily_sales에 누적한 뒤 삭제한다.
 * 대기 중인 주문은 남겨서 처리 누락을 막는다. 반환값은 마감된 주문 수.
 */
export async function closeBusiness(): Promise<number> {
  const snapshot = await getDocs(query(collection(db, "cafe_orders"), where("status", "==", "completed")));
  if (snapshot.empty) return 0;

  const byDate = new Map<string, { revenue: number; count: number; items: Record<string, number> }>();
  snapshot.docs.forEach((d) => {
    const order = d.data() as Omit<Order, "id">;
    const agg = byDate.get(order.date) ?? { revenue: 0, count: 0, items: {} };
    agg.revenue += order.totalPrice;
    agg.count += 1;
    order.items?.forEach((item) => {
      agg.items[item.name] = (agg.items[item.name] ?? 0) + item.quantity;
    });
    byDate.set(order.date, agg);
  });

  // 같은 날 여러 번 마감해도 increment로 누적된다
  const summaryBatch = writeBatch(db);
  byDate.forEach((agg, date) => {
    const itemIncrements: Record<string, ReturnType<typeof increment>> = {};
    Object.entries(agg.items).forEach(([name, qty]) => { itemIncrements[name] = increment(qty); });
    summaryBatch.set(
      doc(db, "daily_sales", date),
      { date, revenue: increment(agg.revenue), orderCount: increment(agg.count), itemCounts: itemIncrements },
      { merge: true }
    );
  });
  await summaryBatch.commit();

  const refs = snapshot.docs.map((d) => d.ref);
  for (let i = 0; i < refs.length; i += BATCH_LIMIT) {
    const batch = writeBatch(db);
    refs.slice(i, i + BATCH_LIMIT).forEach((r) => batch.delete(r));
    await batch.commit();
  }
  return snapshot.size;
}
