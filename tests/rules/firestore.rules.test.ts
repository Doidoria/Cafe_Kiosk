import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";

const rules = readFileSync("firestore.rules", "utf8");
// 규칙 파일에 적힌 관리자 UID를 그대로 사용 (UID가 바뀌어도 테스트를 고칠 필요 없음)
const ADMIN_UID = rules.match(/request\.auth\.uid in \['([^']+)'\]/)?.[1] ?? "ADMIN_UID";

let env: RulesTestEnvironment;

const validMenu = {
  name: "아메리카노",
  price: 2000,
  category: "coffee",
  isSoldOut: false,
  imageUrl: "/menus/signature-americano.png",
  createdAt: 0,
};

const order = (status: string) => ({
  orderNumber: 1,
  items: [{ cartItemId: "m1-default", id: "m1", name: "크로플", price: 3000, quantity: 1 }],
  totalPrice: 3000,
  status,
  createdAt: "2026-11-29T00:00:00.000Z",
  date: "2026-11-29",
  time: "오전 09:00:00",
});

const admin = () => env.authenticatedContext(ADMIN_UID).firestore();
const guest = () => env.unauthenticatedContext().firestore();
const otherUser = () => env.authenticatedContext("someone-else").firestore();

/** 규칙을 끈 상태로 테스트 데이터를 넣는다 */
const seed = (path: string, data: Record<string, unknown>) =>
  env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), path), data);
  });

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: "demo-cafe-kiosk", firestore: { rules } });
});

beforeEach(async () => {
  await env.clearFirestore();
});

afterAll(async () => {
  await env.cleanup();
});

describe("cafe_menus", () => {
  it("누구나 메뉴를 읽을 수 있다", async () => {
    await seed("cafe_menus/m1", validMenu);
    await assertSucceeds(getDoc(doc(guest(), "cafe_menus/m1")));
  });

  it("관리자가 아니면 메뉴를 쓸 수 없다", async () => {
    await assertFails(setDoc(doc(guest(), "cafe_menus/m1"), validMenu));
    await assertFails(setDoc(doc(otherUser(), "cafe_menus/m1"), validMenu));
  });

  it("관리자는 올바른 메뉴를 등록할 수 있다", async () => {
    await assertSucceeds(setDoc(doc(admin(), "cafe_menus/m1"), validMenu));
  });

  it("관리자라도 가격이 숫자가 아니거나 이미지 주소가 허용 형식이 아니면 거부한다", async () => {
    await assertFails(setDoc(doc(admin(), "cafe_menus/m1"), { ...validMenu, price: "2000" }));
    await assertFails(setDoc(doc(admin(), "cafe_menus/m2"), { ...validMenu, imageUrl: "http://example.com/a.png" }));
  });
});

describe("cafe_orders", () => {
  it("클라이언트는 관리자여도 주문을 직접 만들 수 없다 (서버 전용)", async () => {
    await assertFails(setDoc(doc(guest(), "cafe_orders/o1"), order("waiting")));
    await assertFails(setDoc(doc(admin(), "cafe_orders/o1"), order("waiting")));
  });

  it("주문 내역은 관리자만 읽을 수 있다", async () => {
    await seed("cafe_orders/o1", order("waiting"));
    await assertFails(getDoc(doc(guest(), "cafe_orders/o1")));
    await assertFails(getDoc(doc(otherUser(), "cafe_orders/o1")));
    await assertSucceeds(getDoc(doc(admin(), "cafe_orders/o1")));
  });

  it("상태는 한 단계씩 앞으로만 바꿀 수 있다", async () => {
    await seed("cafe_orders/o1", order("waiting"));
    await assertFails(updateDoc(doc(admin(), "cafe_orders/o1"), { status: "completed" }));
    await assertSucceeds(updateDoc(doc(admin(), "cafe_orders/o1"), { status: "preparing" }));
    await assertFails(updateDoc(doc(admin(), "cafe_orders/o1"), { status: "waiting" }));
    await assertSucceeds(updateDoc(doc(admin(), "cafe_orders/o1"), { status: "ready" }));
    await assertSucceeds(updateDoc(doc(admin(), "cafe_orders/o1"), { status: "completed" }));
  });

  it("상태 외의 필드(금액 등)는 관리자도 바꿀 수 없다", async () => {
    await seed("cafe_orders/o1", order("waiting"));
    await assertFails(updateDoc(doc(admin(), "cafe_orders/o1"), { status: "preparing", totalPrice: 0 }));
  });
});

describe("cafe_counters", () => {
  it("주문번호 카운터는 클라이언트가 쓸 수 없다", async () => {
    await assertFails(setDoc(doc(guest(), "cafe_counters/2026-11-29"), { count: 1 }));
    await assertFails(setDoc(doc(admin(), "cafe_counters/2026-11-29"), { count: 1 }));
  });
});

describe("cafe_display", () => {
  const board = { date: "2026-11-29", preparing: [1, 2], ready: [3] };

  it("픽업 안내 문서는 누구나 읽을 수 있다", async () => {
    await seed("cafe_display/2026-11-29", board);
    await assertSucceeds(getDoc(doc(guest(), "cafe_display/2026-11-29")));
  });

  it("관리자만 쓸 수 있고, 번호 외의 필드나 다른 날짜는 거부한다", async () => {
    await assertFails(setDoc(doc(guest(), "cafe_display/2026-11-29"), board));
    await assertSucceeds(setDoc(doc(admin(), "cafe_display/2026-11-29"), board));
    await assertFails(setDoc(doc(admin(), "cafe_display/2026-11-29"), { ...board, items: [] }));
    await assertFails(setDoc(doc(admin(), "cafe_display/2026-11-30"), board));
  });
});

describe("daily_sales", () => {
  it("매출 기록은 관리자만 읽고 쓸 수 있다", async () => {
    const sales = { date: "2026-11-29", revenue: 10000, orderCount: 3, itemCounts: {} };
    await seed("daily_sales/2026-11-29", sales);
    await assertFails(getDoc(doc(guest(), "daily_sales/2026-11-29")));
    await assertSucceeds(getDoc(doc(admin(), "daily_sales/2026-11-29")));
  });
});
