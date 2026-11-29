import { addDoc, collection, deleteDoc, doc, updateDoc, writeBatch } from "firebase/firestore";
import { db } from "../app/firebase";
import type { Menu } from "../types";

export type MenuInput = Pick<Menu, "name" | "price" | "category" | "imageUrl">;

const DEFAULT_MENUS: Omit<Menu, "id" | "createdAt">[] = [
  { name: "시그니처 아메리카노", price: 2000, category: "coffee", isSoldOut: false, imageUrl: "/menus/signature-americano.png" },
  { name: "바닐라 딜라이트", price: 3800, category: "coffee", isSoldOut: false, imageUrl: "/menus/vanilla-delight.png" },
  { name: "제주 한라봉 에이드", price: 4200, category: "beverage", isSoldOut: false, imageUrl: "/menus/hallabong-ade.png" },
  { name: "플레인 크로플", price: 3000, category: "dessert", isSoldOut: false, imageUrl: "/menus/plain-croffle.png" },
  { name: "로컬 아인슈페너", price: 4500, category: "coffee", isSoldOut: false, imageUrl: "/menus/local-einspanner.png" },
  { name: "디카페인 콜드블루", price: 4000, category: "coffee", isSoldOut: false, imageUrl: "/menus/decaf-coldbrew.png" },
  { name: "자몽 허니 블랙티", price: 4500, category: "tea", isSoldOut: false, imageUrl: "/menus/grapefruit-honey-blacktea.png" },
  { name: "앙버터 소금빵", price: 3500, category: "dessert", isSoldOut: false, imageUrl: "/menus/anbutter-saltbread.png" },
];

export async function addMenu(input: MenuInput): Promise<void> {
  await addDoc(collection(db, "cafe_menus"), { ...input, isSoldOut: false, createdAt: Date.now() });
}

export async function updateMenu(menuId: string, input: MenuInput): Promise<void> {
  await updateDoc(doc(db, "cafe_menus", menuId), { ...input });
}

export async function setSoldOut(menuId: string, isSoldOut: boolean): Promise<void> {
  await updateDoc(doc(db, "cafe_menus", menuId), { isSoldOut });
}

export async function deleteMenu(menuId: string): Promise<void> {
  await deleteDoc(doc(db, "cafe_menus", menuId));
}

export async function seedDefaultMenus(): Promise<void> {
  const batch = writeBatch(db);
  const base = Date.now();
  // createdAt을 1ms씩 다르게 줘서 정렬 순서를 고정
  DEFAULT_MENUS.forEach((menu, idx) => {
    batch.set(doc(collection(db, "cafe_menus")), { ...menu, createdAt: base + idx });
  });
  await batch.commit();
}
