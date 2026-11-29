import {
  arrayRemove, arrayUnion, collection, doc, getDocs, increment, query, where, writeBatch,
} from "firebase/firestore";
import { db } from "../app/firebase";
import { NEXT_STATUS, type CartItem, type Order, type OrderRequestItem, type OrderResponse } from "../types";

const BATCH_LIMIT = 450; // Firestore 배치 한도(500)보다 여유 있게

/** 서버가 주문 금액을 다시 계산할 때 쓰는 최소 정보만 보낸다 (가격은 보내지 않음) */
export async function createOrder(items: CartItem[]): Promise<OrderResponse> {
  const payload: { items: OrderRequestItem[] } = {
    items: items.map(({ id, quantity, options }) => ({ menuId: id, quantity, ...(options && { options }) })),
  };

  const res = await fetch("/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => null);

  if (!res.ok) {
    throw new Error(data?.message ?? "주문 처리 중 문제가 발생했습니다.");
  }
  return data as OrderResponse;
}

/**
 * 주문을 다음 상태로 넘기고, 픽업 안내 화면용 번호 목록도 같은 배치로 갱신한다.
 * 관리자 화면이 여러 개 열려 있어도 겹쳐 쓰지 않도록 arrayUnion/arrayRemove를 쓴다.
 */
export async function advanceOrder(order: Order): Promise<void> {
  const next = NEXT_STATUS[order.status];
  if (!next) return;

  const batch = writeBatch(db);
  batch.update(doc(db, "cafe_orders", order.id), { status: next });

  const displayRef = doc(db, "cafe_display", order.date);
  if (next === "ready") {
    batch.set(displayRef, { date: order.date, preparing: arrayRemove(order.orderNumber), ready: arrayUnion(order.orderNumber) }, { merge: true });
  } else if (next === "completed") {
    batch.set(displayRef, { date: order.date, ready: arrayRemove(order.orderNumber) }, { merge: true });
  }
  await batch.commit();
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
