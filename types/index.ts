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

export type OrderStatus = 'waiting' | 'completed';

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
