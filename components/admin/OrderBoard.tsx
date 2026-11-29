"use client";

import type { Order } from "../../types";
import { completeOrder } from "../../lib/orders";
import { toast } from "../../store/useFeedbackStore";

export default function OrderBoard({ orders }: { orders: Order[] }) {
  const handleComplete = async (orderId: string) => {
    try {
      await completeOrder(orderId);
    } catch (error) {
      console.error(error);
      toast.error('주문 상태를 바꾸지 못했습니다.');
    }
  };

  if (orders.length === 0) {
    return (
      <div className="py-20 text-center text-gray-400 text-xl font-bold bg-white rounded-2xl border border-dashed border-gray-300">
        현재 대기 중인 주문이 없습니다.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {orders.map((order) => (
        <div key={order.id} className="bg-white rounded-2xl shadow-lg border-t-8 border-brand overflow-hidden flex flex-col">
          <div className="p-4 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
            <span className="font-black text-xl text-brand">주문번호 {order.orderNumber}</span>
            <span className="text-sm font-bold text-gray-500 bg-white border border-gray-200 px-3 py-1 rounded-full">{order.time}</span>
          </div>
          <div className="p-5 flex-1 flex flex-col gap-4 bg-white">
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
                <span className="font-black text-xl text-white bg-accent px-3 py-1 rounded-lg ml-2 shrink-0">{item.quantity}개</span>
              </div>
            ))}
          </div>
          <div className="p-4 border-t border-gray-100 bg-gray-50">
            <button onClick={() => handleComplete(order.id)} className="w-full py-4 bg-brand hover:bg-brand-dark text-white font-black text-xl rounded-xl shadow-md transition-all active:scale-95">
              제조 완료
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
