"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { Bell, BellOff, LogOut, MonitorPlay } from "lucide-react";
import { auth } from "../firebase";
import { useMenus } from "../../hooks/useMenus";
import { useOrders } from "../../hooks/useOrders";
import { useNewOrderAlert } from "../../hooks/useNewOrderAlert";
import { closeBusiness } from "../../lib/orders";
import { confirmDialog, toast } from "../../store/useFeedbackStore";
import LoginForm from "../../components/admin/LoginForm";
import OrderBoard from "../../components/admin/OrderBoard";
import SalesStats from "../../components/admin/SalesStats";
import MenuManager from "../../components/admin/MenuManager";

type Tab = 'orders' | 'stats' | 'menus';

const TABS: { id: Tab; label: string; activeClass: string }[] = [
  { id: 'orders', label: '주문 현황판', activeClass: 'bg-brand text-white' },
  { id: 'stats', label: '매출 통계', activeClass: 'bg-brand text-white' },
  { id: 'menus', label: '메뉴 관리', activeClass: 'bg-accent text-brand' },
];

export default function AdminPage() {
  const [user, setUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>('orders');
  const [isClosing, setIsClosing] = useState(false);

  const { orders, isLoaded } = useOrders(!!user);
  const { soundEnabled, toggleSound } = useNewOrderAlert(orders, isLoaded);
  const { menus } = useMenus(!!user);

  useEffect(() => {
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthChecked(true);
    });
  }, []);

  const handleCloseBusiness = async () => {
    const ok = await confirmDialog({
      title: '영업을 마감할까요?',
      message: '완료된 주문은 일별 매출로 저장한 뒤 삭제합니다.\n대기 중인 주문은 그대로 남습니다.',
      confirmText: '마감하기',
      danger: true,
    });
    if (!ok) return;

    setIsClosing(true);
    try {
      const count = await closeBusiness();
      if (count === 0) toast.info('마감할 완료 주문이 없습니다.');
      else toast.success(`주문 ${count}건을 매출 기록으로 저장했습니다.`);
    } catch (error) {
      console.error(error);
      toast.error('마감 처리 중 오류가 발생했습니다.');
    } finally {
      setIsClosing(false);
    }
  };

  if (!authChecked) {
    return <div className="min-h-screen flex items-center justify-center text-gray-400 font-bold">확인 중...</div>;
  }
  if (!user) return <LoginForm />;

  const activeOrders = orders.filter((o) => o.status !== 'completed');
  const completedOrders = orders.filter((o) => o.status === 'completed');

  return (
    <div className="min-h-screen bg-gray-100 p-8 pb-20">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 bg-white p-6 rounded-2xl shadow-sm border border-gray-200 gap-4">
        <div>
          <div className="flex items-center gap-4">
            <h1 className="text-3xl font-black text-brand">로컬커피 관리자</h1>
            <button onClick={handleCloseBusiness} disabled={isClosing} className="bg-red-50 text-red-600 border border-red-200 font-bold px-4 py-2 rounded-lg hover:bg-red-100 transition-colors disabled:opacity-60">
              {isClosing ? '마감 처리 중...' : '영업 마감'}
            </button>
            <button
              onClick={toggleSound}
              aria-pressed={soundEnabled}
              className="flex items-center gap-1 text-sm font-bold text-gray-500 hover:text-gray-700 px-3 py-2"
            >
              {soundEnabled ? <Bell size={16} /> : <BellOff size={16} />}
              {soundEnabled ? '알림음 켜짐' : '알림음 꺼짐'}
            </button>
            <Link href="/display" target="_blank" rel="noreferrer" className="flex items-center gap-1 text-sm font-bold text-gray-500 hover:text-gray-700 px-3 py-2">
              <MonitorPlay size={16} />
              픽업 안내 화면
            </Link>
            <button onClick={() => signOut(auth)} className="flex items-center gap-1 text-sm font-bold text-gray-500 hover:text-gray-700 px-3 py-2">
              <LogOut size={16} />
              로그아웃
            </button>
          </div>

          <div className="flex gap-2 mt-4 overflow-x-auto pb-2">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-6 py-2 rounded-lg font-bold transition-all whitespace-nowrap ${activeTab === tab.id ? tab.activeClass : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
        {activeTab === 'orders' && (
          <div className="bg-danger text-white px-6 py-3 rounded-xl font-bold text-lg shadow-md animate-pulse">
            처리 중인 주문: <span className="text-white text-2xl ml-1">{activeOrders.length}</span>건
          </div>
        )}
      </header>

      {activeTab === 'orders' && <OrderBoard orders={activeOrders} />}
      {activeTab === 'stats' && <SalesStats activeOrders={activeOrders} completedOrders={completedOrders} />}
      {activeTab === 'menus' && <MenuManager menus={menus} />}
    </div>
  );
}
