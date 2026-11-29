"use client";

import { Coffee, ShoppingCart, X } from "lucide-react";
import { useCartStore } from "../../store/useCartStore";

interface CartPanelProps {
  isPaying: boolean;
  onCheckout: () => void;
}

export default function CartPanel({ isPaying, onCheckout }: CartPanelProps) {
  const { cart, totalPrice, removeFromCart, updateQuantity, clearCart } = useCartStore();

  return (
    <aside className="w-[380px] bg-white border-l-2 border-accent/20 flex flex-col shadow-2xl z-20">
      <div className="p-6 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center">
        <h2 className="flex items-center gap-2 text-2xl font-bold text-gray-900 tracking-tight">
          <ShoppingCart size={24} className="text-brand" />
          주문 내역
        </h2>
        {cart.length > 0 && <button onClick={clearCart} className="text-sm text-red-500 hover:text-red-700 font-medium">전체삭제</button>}
      </div>

      <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-4">
        {cart.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center text-gray-400 mt-10">
            <div className="w-20 h-20 rounded-full bg-gray-100 flex items-center justify-center text-gray-300 mb-4">
              <Coffee size={36} />
            </div>
            <p className="font-bold text-xl">장바구니가 비었습니다.</p>
          </div>
        ) : (
          cart.map((item) => (
            <div key={item.cartItemId} className="flex flex-col bg-gray-50/50 p-4 rounded-xl border border-gray-100 shadow-sm relative">
              <button
                onClick={() => removeFromCart(item.cartItemId)}
                aria-label={`${item.name} 삭제`}
                className="absolute -top-2 -right-2 w-9 h-9 bg-cream border-2 border-gray-100 text-red-500 rounded-full flex items-center justify-center shadow-md active:scale-90 transition-transform"
              >
                <X size={18} strokeWidth={3} />
              </button>
              <div className="flex justify-between items-start mb-2">
                <div className="flex-1">
                  <p className="font-bold text-[17px] text-gray-800">{item.name}</p>
                  {item.options && (
                    <p className="text-[13px] text-gray-600 mt-1 bg-white px-2 py-1 rounded-md border border-gray-100 inline-block font-medium">
                      {item.options.temperature} / {item.options.size} {item.options.shot > 0 && ` / 샷 ${item.options.shot}추가`}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex justify-between items-center mt-1 border-t border-gray-200 pt-3">
                <div className="flex items-center gap-3 bg-white px-2 py-1 rounded-lg border border-gray-200 shadow-inner">
                  <button onClick={() => updateQuantity(item.cartItemId, -1)} className="w-7 h-7 bg-gray-100 rounded text-gray-600 font-bold hover:bg-gray-200">-</button>
                  <span className="font-bold w-4 text-center text-brand">{item.quantity}</span>
                  <button onClick={() => updateQuantity(item.cartItemId, 1)} className="w-7 h-7 bg-accent/30 rounded text-brand font-bold hover:bg-accent/50">+</button>
                </div>
                <span className="font-black text-xl text-brand">{(item.price * item.quantity).toLocaleString()}원</span>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="p-6 border-t border-gray-100 bg-white shadow-inner">
        <div className="flex justify-between items-center mb-5 bg-cream p-4 rounded-xl border border-accent/30">
          <span className="text-lg font-semibold text-brand">총 결제 금액</span>
          <span className="text-3xl font-black text-brand">{totalPrice.toLocaleString()}원</span>
        </div>
        <div className="flex gap-3">
          <button onClick={clearCart} className="flex-1 py-4 bg-gray-100 text-gray-600 font-bold rounded-xl hover:bg-gray-200 active:scale-95 text-lg">초기화</button>
          <button onClick={onCheckout} disabled={isPaying} className="flex-[2.5] py-4 bg-brand text-cream font-black rounded-xl shadow-lg hover:bg-brand-dark active:scale-95 text-xl tracking-wide disabled:opacity-70">
            {isPaying ? '처리중...' : '주문완료'}
          </button>
        </div>
      </div>
    </aside>
  );
}
