import { useEffect, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "../app/firebase";
import type { Menu } from "../types";

/** 메뉴는 문서 수가 적고 품절 상태가 바로 보여야 해서 실시간 구독을 쓴다 */
export function useMenus(enabled = true) {
  const [menus, setMenus] = useState<Menu[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!enabled) return;
    const unsub = onSnapshot(
      collection(db, "cafe_menus"),
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as Menu);
        list.sort((a, b) => a.createdAt - b.createdAt);
        setMenus(list);
        setIsLoading(false);
      },
      (error) => {
        console.error(error);
        setIsLoading(false);
      }
    );
    return () => unsub();
  }, [enabled]);

  return { menus, isLoading };
}
