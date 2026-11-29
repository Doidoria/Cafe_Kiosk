import { useEffect, useRef, useState } from "react";
import type { Order } from "../types";
import { playNewOrderChime, unlockAudio } from "../lib/sound";
import { toast } from "../store/useFeedbackStore";

const STORAGE_KEY = "cafe-kiosk:order-sound";

function readEnabled(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

/**
 * 처음 불러온 주문은 기준으로만 기억하고, 그 뒤에 새로 들어온 접수 주문에만 알림을 준다.
 * (페이지를 열 때마다 기존 주문 수만큼 소리가 나지 않도록)
 */
export function useNewOrderAlert(orders: Order[], isReady: boolean) {
  const [enabled, setEnabled] = useState(readEnabled);
  const knownIds = useRef<Set<string> | null>(null);

  useEffect(() => {
    if (!isReady) return;
    const waiting = orders.filter((o) => o.status === "waiting");

    if (knownIds.current === null) {
      knownIds.current = new Set(orders.map((o) => o.id));
      return;
    }

    const fresh = waiting.filter((o) => !knownIds.current!.has(o.id));
    orders.forEach((o) => knownIds.current!.add(o.id));
    if (fresh.length === 0) return;

    if (enabled) playNewOrderChime();
    toast.info(`새 주문 ${fresh.map((o) => `#${o.orderNumber}`).join(", ")}`);
  }, [orders, isReady, enabled]);

  // 브라우저 자동재생 정책 때문에 사용자의 첫 클릭에서 오디오를 깨워 둔다
  useEffect(() => {
    const unlock = () => unlockAudio();
    window.addEventListener("pointerdown", unlock);
    return () => window.removeEventListener("pointerdown", unlock);
  }, []);

  const toggle = () => {
    const next = !enabled;
    setEnabled(next);
    try {
      localStorage.setItem(STORAGE_KEY, next ? "on" : "off");
    } catch {
      // 저장 실패 시 이번 세션에만 적용
    }
    if (next) {
      unlockAudio();
      playNewOrderChime();
    }
  };

  return { soundEnabled: enabled, toggleSound: toggle };
}
