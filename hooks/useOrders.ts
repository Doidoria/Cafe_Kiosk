import { useEffect, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "../app/firebase";
import type { Order } from "../types";

/** 보안 규칙상 관리자만 읽을 수 있으므로 로그인 후에만 enabled로 켠다 */
export function useOrders(enabled: boolean) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    const unsub = onSnapshot(collection(db, "cafe_orders"), (snapshot) => {
      const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as Order);
      list.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      setOrders(list);
      setIsLoaded(true);
    });
    return () => unsub();
  }, [enabled]);

  return { orders, isLoaded };
}
