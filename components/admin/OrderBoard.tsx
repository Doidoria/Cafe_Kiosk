"use client";

import { useState } from "react";
import type { Order, OrderStatus } from "../../types";
import { advanceOrder } from "../../lib/orders";
import { toast } from "../../store/useFeedbackStore";

const COLUMNS: { status: OrderStatus; title: string; action: string; accent: string; button: string }[] = [
  { status: 'waiting', title: '접수', action: '제조 시작', accent: 'border-danger', button: 'bg-brand hover:bg-brand-dark text-white' },
  { status: 'preparing', title: '제조중', action: '제조 완료', accent: 'border-accent', button: 'bg-accent hover:brightness-105 text-brand' },
  { status: 'ready', title: '픽업대기', action: '픽업 완료', accent: 'border-brand', button: 'bg-gray-800 hover:bg-gray-900 text-white' },
];

function OrderCard({ order, accent, action, button }: { order: Order; accent: string; action: string; button: string }) {
  const [isSaving, setIsSaving] = useState(false);

  const handleAdvance = async () => {
    setIsSaving(true);
    try {
      await advanceOrder(order);
    } catch (error) {
      console.error(error);
      toast.error('주문 상태를 바꾸지 못했습니다.');
      setIsSaving(false);
    }
    // 성공하면 실시간 구독으로 카드가 다음 칸으로 옮겨가므로 상태를 되돌리지 않는다
  };

  return (
    <div className={`bg-white rounded-2xl shadow-sm border-t-8 ${accent} overflow-hidden flex flex-col`}>
      <div className="p-4 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
        <span className="font-black text-xl text-brand">주문번호 {order.orderNumber}</span>
        <span className="text-sm font-bold text-gray-500 bg-white border border-gray-200 px-3 py-1 rounded-full">{order.time}</span>
      </div>
      <div className="p-5 flex-1 flex flex-col gap-3 bg-white">
        {order.items?.map((item, idx) => (
          <div key={`${item.cartItemId}-${idx}`} className="flex justify-between items-start">
            <div>
              <p className="font-bold text-lg text-gray-800 leading-tight">{item.name}</p>
              {item.options && (
                <p className="text-sm text-gray-500 mt-1 bg-gray-100 inline-block px-2 py-1 rounded-md">
                  {item.options.temperature} / {item.options.size} {item.options.shot > 0 && `/ 샷 ${item.options.shot}추가`}
                </p>
              )}
            </div>
            <span className="font-black text-lg text-white bg-accent px-3 py-1 rounded-lg ml-2 shrink-0">{item.quantity}개</span>
          </div>
        ))}
      </div>
      <div className="p-4 border-t border-gray-100 bg-gray-50">
        <button
          onClick={handleAdvance}
          disabled={isSaving}
          className={`w-full py-3 font-black text-lg rounded-xl shadow-sm transition-all active:scale-95 disabled:opacity-60 ${button}`}
        >
          {action}
        </button>
      </div>
    </div>
  );
}

export default function OrderBoard({ orders }: { orders: Order[] }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
      {COLUMNS.map((col) => {
        const list = orders.filter((o) => o.status === col.status);
        return (
          <section key={col.status} className="bg-gray-200/60 rounded-2xl p-4 flex flex-col gap-4">
            <h2 className="flex items-center justify-between px-1">
              <span className="text-xl font-black text-gray-800">{col.title}</span>
              <span className="text-sm font-bold text-gray-600 bg-white px-3 py-1 rounded-full">{list.length}건</span>
            </h2>
            {list.length === 0 ? (
              <p className="py-10 text-center text-gray-400 font-bold bg-white/60 rounded-xl border border-dashed border-gray-300">
                주문이 없습니다
              </p>
            ) : (
              list.map((order) => (
                <OrderCard key={order.id} order={order} accent={col.accent} action={col.action} button={col.button} />
              ))
            )}
          </section>
        );
      })}
    </div>
  );
}
