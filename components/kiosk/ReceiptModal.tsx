"use client";

import { useEffect } from "react";
import { Check } from "lucide-react";

export interface Receipt {
  orderNumber: number;
  totalPrice: number;
}

interface ReceiptModalProps {
  receipt: Receipt;
  onClose: () => void;
}

const AUTO_CLOSE_MS = 5000;

export default function ReceiptModal({ receipt, onClose }: ReceiptModalProps) {
  useEffect(() => {
    const timer = setTimeout(onClose, AUTO_CLOSE_MS);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className="absolute inset-0 bg-brand/90 backdrop-blur-md z-[100] flex items-center justify-center p-4">
      <div role="dialog" aria-modal="true" className="bg-white rounded-t-3xl rounded-b-lg w-full max-w-[400px] shadow-2xl flex flex-col relative overflow-hidden">
        <div className="absolute bottom-0 w-full h-4 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMiIgaGVpZ2h0PSIxMCI+PHBvbHlnb24gZmlsbD0iIzIyNEU0OCIgcG9pbnRzPSIwLDEwIDYsMCAxMiwxMCAiLz48L3N2Zz4=')] bg-repeat-x opacity-10"></div>
        <div className="p-8 flex flex-col items-center border-b-2 border-dashed border-gray-300">
          <div className="w-16 h-16 bg-accent rounded-full flex items-center justify-center text-white mb-4 shadow-lg">
            <Check size={34} strokeWidth={3} />
          </div>
          <h2 className="text-2xl font-black text-gray-800 mb-1">결제가 완료되었습니다</h2>
          <p className="text-gray-500 font-medium">카드를 뽑아주세요</p>
        </div>
        <div className="p-8 flex flex-col bg-gray-50 flex-1">
          <p className="text-center font-bold text-gray-500 mb-2">대기번호</p>
          <p className="text-center text-7xl font-black text-brand mb-8 tracking-tighter">{receipt.orderNumber}</p>
          <div className="border-t-2 border-gray-200 pt-4 flex justify-between items-center mb-6">
            <span className="font-bold text-gray-600">결제 금액</span>
            <span className="text-2xl font-black text-gray-800">{receipt.totalPrice.toLocaleString()}원</span>
          </div>
          <button onClick={onClose} className="w-full py-4 bg-gray-200 text-gray-600 font-bold rounded-xl hover:bg-gray-300 transition-colors">
            돌아가기 (5초 뒤 자동닫힘)
          </button>
        </div>
      </div>
    </div>
  );
}
