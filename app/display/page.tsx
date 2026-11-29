"use client";

import { useEffect, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "../firebase";
import { getDateKey } from "../../lib/date";
import type { DisplayBoard } from "../../types";

const DATE_CHECK_MS = 60_000;

/** 자정이 지나면 다음 날 문서를 구독하도록 1분마다 날짜를 확인한다 */
function useDateKey() {
  const [dateKey, setDateKey] = useState(getDateKey);
  useEffect(() => {
    const timer = setInterval(() => setDateKey(getDateKey()), DATE_CHECK_MS);
    return () => clearInterval(timer);
  }, []);
  return dateKey;
}

/**
 * 매장 TV용 픽업 안내 화면.
 * 주문 내역은 관리자만 볼 수 있으므로 번호만 담긴 cafe_display/{날짜} 문서 하나만 구독한다.
 */
export default function DisplayPage() {
  const dateKey = useDateKey();
  const [board, setBoard] = useState<DisplayBoard | null>(null);

  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, "cafe_display", dateKey),
      (snap) => setBoard(snap.exists() ? (snap.data() as DisplayBoard) : { date: dateKey, preparing: [], ready: [] }),
      (error) => console.error(error)
    );
    return () => unsub();
  }, [dateKey]);

  const preparing = [...(board?.preparing ?? [])].sort((a, b) => a - b);
  const ready = [...(board?.ready ?? [])].sort((a, b) => a - b);

  return (
    <main className="min-h-screen bg-brand text-cream flex flex-col">
      <header className="px-10 py-6 flex items-center gap-3 border-b-2 border-accent/30">
        <div className="w-12 h-12 rounded-full bg-accent flex items-center justify-center font-bold text-brand text-2xl">로</div>
        <h1 className="text-4xl font-bold tracking-tighter">로컬커피 <span className="text-xl text-accent/80 font-medium">LOCAL COFFEE</span></h1>
      </header>

      <div className="flex-1 grid grid-cols-1 md:grid-cols-[2fr_3fr]">
        <section className="p-10 border-b-2 md:border-b-0 md:border-r-2 border-accent/30">
          <h2 className="text-3xl font-bold text-cream/80 mb-8">준비 중</h2>
          {preparing.length === 0 ? (
            <p className="text-2xl text-cream/40">대기 중인 주문이 없습니다</p>
          ) : (
            <ul className="grid grid-cols-3 gap-4">
              {preparing.map((n) => (
                <li key={n} className="py-4 rounded-2xl bg-white/10 text-center text-5xl font-black text-cream/80">{n}</li>
              ))}
            </ul>
          )}
        </section>

        <section className="p-10" aria-live="polite">
          <h2 className="text-3xl font-bold text-accent mb-8">픽업해 주세요</h2>
          {ready.length === 0 ? (
            <p className="text-2xl text-cream/40">준비된 주문이 없습니다</p>
          ) : (
            <ul className="grid grid-cols-2 lg:grid-cols-3 gap-6">
              {ready.map((n) => (
                <li key={n} className="py-8 rounded-3xl bg-accent text-center text-7xl font-black text-brand shadow-lg">{n}</li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
