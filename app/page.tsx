"use client";

import { useCallback, useState } from "react";
import { useCartStore } from "../store/useCartStore";
import { toast } from "../store/useFeedbackStore";
import { useMenus } from "../hooks/useMenus";
import { createOrder } from "../lib/orders";
import MenuGrid from "../components/kiosk/MenuGrid";
import CartPanel from "../components/kiosk/CartPanel";
import OptionModal from "../components/kiosk/OptionModal";
import ReceiptModal, { type Receipt } from "../components/kiosk/ReceiptModal";
import type { CartItem, Category, Menu } from "../types";

const categories: { id: 'all' | Category; name: string }[] = [
  { id: 'all', name: '전체' },
  { id: 'coffee', name: '커피' },
  { id: 'beverage', name: '음료' },
  { id: 'tea', name: '티' },
  { id: 'dessert', name: '디저트/스낵' },
];

export default function Home() {
  const { cart, totalPrice, addToCart, clearCart } = useCartStore();
  const { menus, isLoading } = useMenus();

  const [activeCategory, setActiveCategory] = useState<'all' | Category>('all');
  const [selectedMenu, setSelectedMenu] = useState<Menu | null>(null);
  const [isPaying, setIsPaying] = useState(false);
  const [receipt, setReceipt] = useState<Receipt | null>(null);

  const closeReceipt = useCallback(() => setReceipt(null), []);

  const handleAdd = (item: CartItem) => {
    addToCart(item);
    setSelectedMenu(null);
  };

  const handleCheckout = async () => {
    if (cart.length === 0) {
      toast.info('메뉴를 먼저 담아주세요.');
      return;
    }

    // 장바구니에 담은 뒤 품절되거나 삭제된 메뉴는 주문하지 않는다
    const unavailable = cart.filter((c) => {
      const menu = menus.find((m) => m.id === c.id);
      return !menu || menu.isSoldOut;
    });
    if (unavailable.length > 0) {
      toast.error(`품절된 메뉴가 있습니다: ${unavailable.map((u) => u.name).join(', ')}`);
      return;
    }

    setIsPaying(true);
    try {
      const orderNumber = await createOrder(cart, totalPrice);
      setReceipt({ orderNumber, totalPrice });
      clearCart();
    } catch (error) {
      console.error(error);
      toast.error('주문 처리 중 문제가 발생했습니다. 다시 시도해 주세요.');
    } finally {
      setIsPaying(false);
    }
  };

  const filteredMenus = activeCategory === 'all' ? menus : menus.filter((m) => m.category === activeCategory);

  return (
    <main className="flex w-full h-screen bg-cream text-ink relative overflow-hidden">
      <div className="flex-1 flex flex-col h-full">
        <header className="w-full bg-brand p-5 flex items-center justify-between shadow-md border-b-2 border-accent/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-accent flex items-center justify-center font-bold text-brand text-xl">로</div>
            <h1 className="text-3xl font-bold text-cream tracking-tighter">로컬커피 <span className="text-[16px] text-accent/80 font-medium">LOCAL COFFEE</span></h1>
          </div>
        </header>

        <nav className="w-full bg-white p-3 shadow-sm border-b border-gray-100 flex gap-2 z-10">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`px-6 py-3 rounded-xl font-bold text-lg transition-all ${activeCategory === cat.id ? 'bg-brand text-white shadow-md' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'}`}
            >
              {cat.name}
            </button>
          ))}
        </nav>

        <div className="flex-1 p-6 overflow-y-auto bg-gray-50/50">
          <MenuGrid menus={filteredMenus} isLoading={isLoading} onSelect={(menu) => !menu.isSoldOut && setSelectedMenu(menu)} />
        </div>
      </div>

      <CartPanel isPaying={isPaying} onCheckout={handleCheckout} />

      {selectedMenu && (
        <OptionModal key={selectedMenu.id} menu={selectedMenu} onClose={() => setSelectedMenu(null)} onAdd={handleAdd} />
      )}

      {receipt && <ReceiptModal receipt={receipt} onClose={closeReceipt} />}
    </main>
  );
}
