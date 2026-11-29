import type { Order } from "../../types";
import SalesHistory from "./SalesHistory";

interface SalesStatsProps {
  activeOrders: Order[];
  completedOrders: Order[];
}

const RANK_COLORS = ['bg-accent', 'bg-gray-400', 'bg-yellow-700'];

export default function SalesStats({ activeOrders, completedOrders }: SalesStatsProps) {
  const totalRevenue = completedOrders.reduce((acc, order) => acc + order.totalPrice, 0);

  const itemCounts: Record<string, number> = {};
  completedOrders.forEach((order) => {
    order.items?.forEach((item) => {
      itemCounts[item.name] = (itemCounts[item.name] ?? 0) + item.quantity;
    });
  });
  const popularItems = Object.entries(itemCounts).sort((a, b) => b[1] - a[1]).slice(0, 3);

  const cards = [
    { label: '마감 전 매출', value: totalRevenue.toLocaleString(), unit: '원', border: 'border-accent' },
    { label: '픽업 완료 건수', value: completedOrders.length, unit: '건', border: 'border-brand' },
    { label: '처리 중인 주문', value: activeOrders.length, unit: '건', border: 'border-danger' },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {cards.map((card) => (
          <div key={card.label} className={`bg-white p-6 rounded-2xl shadow-sm border-l-8 ${card.border}`}>
            <p className="text-gray-500 font-bold mb-2">{card.label}</p>
            <h2 className="text-4xl font-black text-gray-800">{card.value}<span className="text-2xl ml-1">{card.unit}</span></h2>
          </div>
        ))}
      </div>
      <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-200">
        <h3 className="text-2xl font-bold text-gray-800 mb-6">마감 전 인기 메뉴 Top 3</h3>
        {popularItems.length === 0 ? (
          <p className="text-gray-400 font-medium">아직 판매된 메뉴가 없습니다.</p>
        ) : (
          <div className="flex flex-col gap-4">
            {popularItems.map(([name, count], index) => (
              <div key={name} className="flex items-center gap-4 bg-gray-50 p-4 rounded-xl">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-black text-white text-xl ${RANK_COLORS[index]}`}>{index + 1}</div>
                <div className="flex-1"><p className="font-bold text-xl text-gray-800">{name}</p></div>
                <div className="font-black text-2xl text-brand">{count}잔</div>
              </div>
            ))}
          </div>
        )}
      </div>
      <SalesHistory />
    </div>
  );
}
