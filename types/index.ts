export type Category = 'coffee' | 'beverage' | 'tea' | 'dessert';

export interface Menu {
  id: string;
  name: string;
  price: number;
  category: Category;
  imageUrl: string;
  imagePath?: string; // Storage 경로 (삭제 시 사용)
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
