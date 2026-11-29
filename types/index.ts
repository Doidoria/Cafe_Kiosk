export type Category = 'coffee' | 'beverage' | 'tea' | 'dessert';

export interface Menu {
  id: string;
  name: string;
  price: number;
  category: Category;
  imageUrl: string; // /menus/* 정적 이미지 또는 https 외부 URL
  isSoldOut: boolean;
  createdAt: number;
}

export interface CartOptions {
  temperature: 'HOT' | 'ICE';
  size: 'Regular' | 'Large';
  shot: number;
}

export interface CartItem {
  cartItemId: string;
  id: string;
  name: string;
  price: number;
  quantity: number;
  options?: CartOptions;
}

/** 접수 → 제조중 → 픽업대기 → 픽업완료. completed만 매출 집계 대상 */
export type OrderStatus = 'waiting' | 'preparing' | 'ready' | 'completed';

export const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  waiting: 'preparing',
  preparing: 'ready',
  ready: 'completed',
};

/** 픽업 안내 화면용 공개 문서. 주문 내역 없이 번호만 담는다 */
export interface DisplayBoard {
  date: string;
  preparing: number[];
  ready: number[];
}

export interface Order {
  id: string;
  orderNumber: number;
  items: CartItem[];
  totalPrice: number;
  status: OrderStatus;
  createdAt: string;
  date: string;
  time: string;
}

/** 주문 API 요청: 가격은 보내지 않고 서버가 DB 기준으로 계산한다 */
export interface OrderRequestItem {
  menuId: string;
  quantity: number;
  options?: CartOptions;
}

export interface OrderResponse {
  orderNumber: number;
  totalPrice: number;
}

/** 영업 마감 때 날짜별로 누적되는 매출 기록 (daily_sales/{date}) */
export interface DailySales {
  date: string;
  revenue: number;
  orderCount: number;
  itemCounts: Record<string, number>;
}
