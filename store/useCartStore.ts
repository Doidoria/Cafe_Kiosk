import { create } from 'zustand';
import type { CartItem } from '../types';

export type { CartItem };

interface CartState {
  cart: CartItem[];
  totalPrice: number;
  addToCart: (item: CartItem) => void;
  removeFromCart: (cartItemId: string) => void;
  updateQuantity: (cartItemId: string, delta: number) => void;
  clearCart: () => void;
}

const MAX_QUANTITY = 20;
const calcTotal = (cart: CartItem[]) => cart.reduce((total, i) => total + i.price * i.quantity, 0);

export const useCartStore = create<CartState>((set) => ({
  cart: [],
  totalPrice: 0,

  addToCart: (item) =>
    set((state) => {
      const exists = state.cart.some((c) => c.cartItemId === item.cartItemId);
      // 기존 객체를 직접 수정하지 않고 새 객체로 교체 (불변성 유지)
      const newCart = exists
        ? state.cart.map((c) =>
            c.cartItemId === item.cartItemId
              ? { ...c, quantity: Math.min(MAX_QUANTITY, c.quantity + item.quantity) }
              : c
          )
        : [...state.cart, item];
      return { cart: newCart, totalPrice: calcTotal(newCart) };
    }),

  removeFromCart: (cartItemId) =>
    set((state) => {
      const newCart = state.cart.filter((item) => item.cartItemId !== cartItemId);
      return { cart: newCart, totalPrice: calcTotal(newCart) };
    }),

  updateQuantity: (cartItemId, delta) =>
    set((state) => {
      const newCart = state.cart.map((item) =>
        item.cartItemId === cartItemId
          ? { ...item, quantity: Math.min(MAX_QUANTITY, Math.max(1, item.quantity + delta)) }
          : item
      );
      return { cart: newCart, totalPrice: calcTotal(newCart) };
    }),

  clearCart: () => set({ cart: [], totalPrice: 0 }),
}));
