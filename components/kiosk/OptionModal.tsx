"use client";

import { useState } from "react";
import { Flame, Snowflake, X } from "lucide-react";
import type { CartItem, CartOptions, Menu } from "../../types";
import { MAX_QUANTITY, MAX_SHOT, SIZE_UP_PRICE, calcOptionPrice } from "../../lib/pricing";

interface OptionModalProps {
  menu: Menu;
  onClose: () => void;
  onAdd: (item: CartItem) => void;
}

function Stepper({ value, onChange, min, max }: { value: number; onChange: (v: number) => void; min: number; max: number }) {
  return (
    <div className="flex items-center gap-5 bg-white p-3 rounded-2xl border border-gray-100 inline-flex shadow-inner">
      <button onClick={() => onChange(Math.max(min, value - 1))} className="w-12 h-12 rounded-full bg-gray-100 font-bold text-3xl text-gray-500">-</button>
      <span className="text-3xl font-black w-8 text-center text-brand">{value}</span>
      <button onClick={() => onChange(Math.min(max, value + 1))} className="w-12 h-12 rounded-full bg-accent font-bold text-3xl text-brand">+</button>
    </div>
  );
}

/** 메뉴가 바뀔 때 key로 다시 마운트해서 옵션 상태를 초기화한다 */
export default function OptionModal({ menu, onClose, onAdd }: OptionModalProps) {
  const hasOptions = menu.category !== 'dessert';
  const [temp, setTemp] = useState<CartOptions['temperature']>('ICE');
  const [size, setSize] = useState<CartOptions['size']>('Regular');
  const [shot, setShot] = useState(0);
  const [quantity, setQuantity] = useState(1);

  const options: CartOptions | undefined = hasOptions ? { temperature: temp, size, shot } : undefined;
  const unitPrice = menu.price + calcOptionPrice(options);

  const handleAdd = () => {
    const item: CartItem = {
      cartItemId: options ? `${menu.id}-${temp}-${size}-${shot}` : `${menu.id}-default`,
      id: menu.id,
      name: menu.name,
      price: unitPrice,
      quantity,
    };
    // Firestore는 undefined 필드를 저장하지 못해서 옵션이 있을 때만 넣는다
    if (options) item.options = options;
    onAdd(item);
  };

  const choiceClass = (active: boolean, activeClass: string) =>
    `flex-1 py-4 font-bold rounded-2xl border-4 transition-all text-xl ${active ? activeClass : 'border-gray-200 bg-white text-gray-400'}`;

  return (
    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm z-[50] flex items-center justify-center p-4">
      <div role="dialog" aria-modal="true" className="bg-white rounded-3xl w-full max-w-[450px] shadow-2xl overflow-hidden flex flex-col border-4 border-accent">
        <div className="bg-brand p-6 flex justify-between items-center border-b-2 border-accent/30">
          <h3 className="text-2xl font-bold text-cream">{menu.name} <span className="text-sm text-cream/80">옵션</span></h3>
          <button onClick={onClose} aria-label="닫기" className="text-accent hover:scale-110">
            <X size={30} strokeWidth={3} />
          </button>
        </div>

        <div className="p-7 flex flex-col gap-6 bg-gray-50/50">
          {hasOptions && (
            <>
              <div>
                <p className="font-bold text-gray-800 mb-3 text-lg">온도</p>
                <div className="flex gap-3">
                  <button onClick={() => setTemp('ICE')} className={`${choiceClass(temp === 'ICE', 'border-accent bg-accent/10 text-brand')} flex items-center justify-center gap-2`}>
                    <Snowflake size={22} /> ICE
                  </button>
                  <button onClick={() => setTemp('HOT')} className={`${choiceClass(temp === 'HOT', 'border-danger bg-danger/10 text-red-600')} flex items-center justify-center gap-2`}>
                    <Flame size={22} /> HOT
                  </button>
                </div>
              </div>
              <div>
                <p className="font-bold text-gray-800 mb-3 text-lg">사이즈</p>
                <div className="flex gap-3">
                  <button onClick={() => setSize('Regular')} className={choiceClass(size === 'Regular', 'border-brand bg-brand/5 text-brand')}>Regular</button>
                  <button onClick={() => setSize('Large')} className={choiceClass(size === 'Large', 'border-brand bg-brand/5 text-brand')}>Large (+{SIZE_UP_PRICE}원)</button>
                </div>
              </div>
              {menu.category === 'coffee' && (
                <div>
                  <p className="font-bold text-gray-800 mb-3 text-lg">샷 추가</p>
                  <Stepper value={shot} onChange={setShot} min={0} max={MAX_SHOT} />
                </div>
              )}
            </>
          )}
          <div className="pt-4 border-t border-gray-200">
            <p className="font-bold text-gray-800 mb-3 text-lg">수량</p>
            <Stepper value={quantity} onChange={setQuantity} min={1} max={MAX_QUANTITY} />
          </div>
        </div>

        <div className="p-6 border-t border-gray-100 bg-white shadow-inner">
          <button onClick={handleAdd} className="w-full py-5 bg-brand text-cream font-black rounded-2xl shadow-xl transition-all active:scale-95 text-2xl tracking-wide">
            {(unitPrice * quantity).toLocaleString()}원 담기
          </button>
        </div>
      </div>
    </div>
  );
}
