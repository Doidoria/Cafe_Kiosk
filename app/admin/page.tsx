"use client";

import { useState, useEffect, useRef } from "react";
import {
  collection, onSnapshot, doc, addDoc, updateDoc, deleteDoc, getDocs, query, where,
  writeBatch, increment, type DocumentReference,
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";
import { onAuthStateChanged, signInWithEmailAndPassword, signOut, type User } from "firebase/auth";
import { db, storage, auth } from "../firebase";
import { v4 as uuidv4 } from 'uuid';
import type { Category, Menu, Order } from "../../types";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const BATCH_LIMIT = 450; // Firestore 배치 한도(500) 여유분

const DEFAULT_MENUS: Omit<Menu, 'id' | 'createdAt'>[] = [
  { name: "시그니처 아메리카노", price: 2000, category: "coffee", isSoldOut: false, imageUrl: "/menus/signature-americano.png" },
  { name: "바닐라 딜라이트", price: 3800, category: "coffee", isSoldOut: false, imageUrl: "/menus/vanilla-delight.png" },
  { name: "제주 한라봉 에이드", price: 4200, category: "beverage", isSoldOut: false, imageUrl: "/menus/hallabong-ade.png" },
  { name: "플레인 크로플", price: 3000, category: "dessert", isSoldOut: false, imageUrl: "/menus/plain-croffle.png" },
  { name: "로컬 아인슈페너", price: 4500, category: "coffee", isSoldOut: false, imageUrl: "/menus/local-einspanner.png" },
  { name: "디카페인 콜드블루", price: 4000, category: "coffee", isSoldOut: false, imageUrl: "/menus/decaf-coldbrew.png" },
  { name: "자몽 허니 블랙티", price: 4500, category: "tea", isSoldOut: false, imageUrl: "/menus/grapefruit-honey-blacktea.png" },
  { name: "앙버터 소금빵", price: 3500, category: "dessert", isSoldOut: false, imageUrl: "/menus/anbutter-saltbread.png" },
];

/** 관리자 로그인 화면 */
function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch {
      setError('이메일 또는 비밀번호가 올바르지 않습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-6">
      <form onSubmit={handleLogin} className="w-full max-w-sm bg-white p-8 rounded-2xl shadow-sm border border-gray-200 flex flex-col gap-4">
        <h1 className="text-2xl font-black text-[#224E48]">로컬커피 관리자 로그인</h1>
        <input type="email" required autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} placeholder="이메일" className="w-full p-3 rounded-xl border border-gray-200 font-bold outline-none focus:border-[#224E48]" />
        <input type="password" required autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} placeholder="비밀번호" className="w-full p-3 rounded-xl border border-gray-200 font-bold outline-none focus:border-[#224E48]" />
        {error && <p className="text-sm font-bold text-red-500">{error}</p>}
        <button type="submit" disabled={isLoading} className="w-full py-3 bg-[#224E48] text-white font-black rounded-xl disabled:opacity-70">
          {isLoading ? '로그인 중...' : '로그인'}
        </button>
      </form>
    </div>
  );
}

export default function AdminPage() {
  const [user, setUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [allOrders, setAllOrders] = useState<Order[]>([]);
  const [menus, setMenus] = useState<Menu[]>([]);
  const [activeTab, setActiveTab] = useState<'orders' | 'stats' | 'menus'>('orders');
  const [newMenu, setNewMenu] = useState<{ name: string; price: string; category: Category }>({ name: '', price: '', category: 'coffee' });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthChecked(true);
    });
  }, []);

  // 로그인한 뒤에만 구독 (보안 규칙상 비로그인 시 주문 읽기 불가)
  useEffect(() => {
    if (!user) return;
    const unsubOrders = onSnapshot(collection(db, "cafe_orders"), (snapshot) => {
      const orders = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as Order);
      orders.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      setAllOrders(orders);
    });
    const unsubMenus = onSnapshot(collection(db, "cafe_menus"), (snapshot) => {
      const fetched = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as Menu);
      fetched.sort((a, b) => a.createdAt - b.createdAt);
      setMenus(fetched);
    });
    return () => { unsubOrders(); unsubMenus(); };
  }, [user]);

  const completeOrder = async (orderId: string) => {
    await updateDoc(doc(db, "cafe_orders", orderId), { status: "completed" });
  };

  /** 삭제 작업을 배치 한도에 맞춰 나눠 커밋 */
  const commitDeletes = async (refs: DocumentReference[]) => {
    for (let i = 0; i < refs.length; i += BATCH_LIMIT) {
      const batch = writeBatch(db);
      refs.slice(i, i + BATCH_LIMIT).forEach((r) => batch.delete(r));
      await batch.commit();
    }
  };

  /**
   * 영업 마감: 완료된 주문을 일별 매출(daily_sales/{date})로 집계 저장한 뒤 삭제.
   * 대기 중인 주문은 남겨두어 처리 누락을 방지.
   */
  const handleCloseBusiness = async () => {
    if (!window.confirm("🚨 영업을 마감하시겠습니까?\n완료된 주문은 일별 매출로 저장된 뒤 삭제됩니다. (대기 중 주문은 유지)")) return;
    setIsClosing(true);
    try {
      const snapshot = await getDocs(query(collection(db, "cafe_orders"), where("status", "==", "completed")));
      if (snapshot.empty) {
        alert("마감할 완료 주문이 없습니다.");
        return;
      }

      // 주문 날짜별로 집계
      const byDate = new Map<string, { revenue: number; count: number; items: Record<string, number> }>();
      snapshot.docs.forEach((d) => {
        const order = d.data() as Omit<Order, 'id'>;
        const agg = byDate.get(order.date) ?? { revenue: 0, count: 0, items: {} };
        agg.revenue += order.totalPrice;
        agg.count += 1;
        order.items?.forEach((item) => {
          agg.items[item.name] = (agg.items[item.name] ?? 0) + item.quantity;
        });
        byDate.set(order.date, agg);
      });

      // 집계 먼저 저장 (increment로 같은 날 여러 번 마감해도 누적)
      const summaryBatch = writeBatch(db);
      byDate.forEach((agg, date) => {
        const itemIncrements: Record<string, ReturnType<typeof increment>> = {};
        Object.entries(agg.items).forEach(([name, qty]) => { itemIncrements[name] = increment(qty); });
        summaryBatch.set(
          doc(db, "daily_sales", date),
          { date, revenue: increment(agg.revenue), orderCount: increment(agg.count), itemCounts: itemIncrements },
          { merge: true }
        );
      });
      await summaryBatch.commit();

      await commitDeletes(snapshot.docs.map((d) => d.ref));
      alert(`영업 마감 완료: ${snapshot.size}건이 매출 기록으로 저장되었습니다.`);
    } catch (error) {
      console.error(error);
      alert("마감 처리 중 오류가 발생했습니다.");
    } finally {
      setIsClosing(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('이미지 파일만 업로드할 수 있습니다.');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      alert('이미지는 5MB 이하만 업로드할 수 있습니다.');
      e.target.value = '';
      return;
    }
    setImageFile(file);
    const reader = new FileReader();
    reader.onloadend = () => { setImagePreview(reader.result as string); };
    reader.readAsDataURL(file);
  };

  const handleAddMenu = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newMenu.name.trim();
    const price = Number(newMenu.price);
    if (!name || name.length > 30) return alert("메뉴 이름을 1~30자로 입력해주세요!");
    if (!Number.isInteger(price) || price <= 0 || price > 100000) return alert("가격은 1~100,000원 사이의 정수로 입력해주세요!");
    if (!imageFile) return alert("메뉴 이미지를 등록해주세요!");

    setIsUploading(true);
    try {
      const imagePath = `uploads/${uuidv4()}_${imageFile.name}`;
      const snapshot = await uploadBytes(ref(storage, imagePath), imageFile, { contentType: imageFile.type });
      const imageUrl = await getDownloadURL(snapshot.ref);

      await addDoc(collection(db, "cafe_menus"), {
        name, price, category: newMenu.category, imageUrl, imagePath, isSoldOut: false, createdAt: Date.now(),
      });

      setNewMenu({ name: '', price: '', category: 'coffee' });
      setImageFile(null); setImagePreview(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      alert("새로운 메뉴가 이미지와 함께 등록되었습니다!");
    } catch (error) {
      console.error(error);
      alert("메뉴 등록 중 오류가 발생했습니다.");
    } finally { setIsUploading(false); }
  };

  const toggleSoldOut = async (menuId: string, currentStatus: boolean) => {
    await updateDoc(doc(db, "cafe_menus", menuId), { isSoldOut: !currentStatus });
  };

  const deleteMenu = async (menu: Menu) => {
    if (!window.confirm("이 메뉴를 완전히 삭제하시겠습니까?")) return;
    await deleteDoc(doc(db, "cafe_menus", menu.id));
    // Storage 이미지도 함께 삭제 (기본 메뉴의 /menus/* 정적 이미지는 제외)
    const storagePath = menu.imagePath ?? (menu.imageUrl.startsWith('https://firebasestorage') ? menu.imageUrl : null);
    if (storagePath) {
      try { await deleteObject(ref(storage, storagePath)); }
      catch (error) { console.warn('이미지 삭제 실패(이미 삭제되었을 수 있음):', error); }
    }
  };

  const loadDefaultMenus = async () => {
    if (isSeeding || menus.length > 0) return;
    setIsSeeding(true);
    try {
      const batch = writeBatch(db);
      const base = Date.now();
      // createdAt을 1ms씩 다르게 → 정렬 순서 고정
      DEFAULT_MENUS.forEach((menu, idx) => {
        batch.set(doc(collection(db, "cafe_menus")), { ...menu, createdAt: base + idx });
      });
      await batch.commit();
      alert("기본 메뉴 8종이 성공적으로 세팅되었습니다!");
    } catch (error) {
      console.error(error);
      alert("기본 메뉴 세팅 중 오류가 발생했습니다.");
    } finally {
      setIsSeeding(false);
    }
  };

  if (!authChecked) {
    return <div className="min-h-screen flex items-center justify-center text-gray-400 font-bold">확인 중...</div>;
  }
  if (!user) return <LoginForm />;

  const waitingOrders = allOrders.filter(o => o.status === "waiting");
  const completedOrders = allOrders.filter(o => o.status === "completed");
  const totalRevenue = completedOrders.reduce((acc, order) => acc + order.totalPrice, 0);

  const itemCounts: Record<string, number> = {};
  completedOrders.forEach(order => {
    order.items?.forEach((item) => {
      itemCounts[item.name] = (itemCounts[item.name] || 0) + item.quantity;
    });
  });
  const popularItems = Object.entries(itemCounts).sort((a, b) => b[1] - a[1]).slice(0, 3);

  return (
    <div className="min-h-screen bg-gray-100 p-8 font-sans pb-20">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 bg-white p-6 rounded-2xl shadow-sm border border-gray-200 gap-4">
        <div>
          <div className="flex items-center gap-4">
            <h1 className="text-3xl font-black text-[#224E48]">로컬커피 어드민 시스템 👨‍🍳</h1>
            <button onClick={handleCloseBusiness} disabled={isClosing} className="bg-red-50 text-red-600 border border-red-200 font-bold px-4 py-2 rounded-lg hover:bg-red-100 transition-colors disabled:opacity-60">
              {isClosing ? '마감 처리 중...' : '영업 마감'}
            </button>
            <button onClick={() => signOut(auth)} className="text-sm font-bold text-gray-500 hover:text-gray-700 px-3 py-2">
              로그아웃
            </button>
          </div>
          
          <div className="flex gap-2 mt-4 overflow-x-auto pb-2">
            <button onClick={() => setActiveTab('orders')} className={`px-6 py-2 rounded-lg font-bold transition-all whitespace-nowrap ${activeTab === 'orders' ? 'bg-[#224E48] text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>주문 현황판</button>
            <button onClick={() => setActiveTab('stats')} className={`px-6 py-2 rounded-lg font-bold transition-all whitespace-nowrap ${activeTab === 'stats' ? 'bg-[#224E48] text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>매출 통계</button>
            <button onClick={() => setActiveTab('menus')} className={`px-6 py-2 rounded-lg font-bold transition-all whitespace-nowrap ${activeTab === 'menus' ? 'bg-[#D8B868] text-[#224E48]' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>메뉴 관리 (CRUD)</button>
          </div>
        </div>
        {activeTab === 'orders' && (
          <div className="bg-[#F47373] text-white px-6 py-3 rounded-xl font-bold text-lg shadow-md animate-pulse">
            대기중인 주문: <span className="text-white text-2xl ml-1">{waitingOrders.length}</span>건
          </div>
        )}
      </header>

      {/* 1. 주문 현황판 탭 (복구 완료!) */}
      {activeTab === 'orders' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {waitingOrders.length === 0 ? (
            <div className="col-span-full py-20 text-center text-gray-400 text-xl font-bold bg-white rounded-2xl border border-dashed border-gray-300">현재 대기 중인 주문이 없습니다.</div>
          ) : (
            waitingOrders.map((order) => (
              <div key={order.id} className="bg-white rounded-2xl shadow-lg border-t-8 border-[#224E48] overflow-hidden flex flex-col animate-in slide-in-from-bottom-4 duration-300">
                <div className="p-4 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
                  <span className="font-black text-xl text-[#224E48]">주문번호 {order.orderNumber || '?'}</span>
                  <span className="text-sm font-bold text-gray-500 bg-white border border-gray-200 px-3 py-1 rounded-full">{order.time || ''}</span>
                </div>
                <div className="p-5 flex-1 flex flex-col gap-4 bg-white">
                  {/* 에러 방지 안전장치(?)가 포함된 렌더링 */}
                  {order.items?.map((item, idx) => (
                    <div key={idx} className="flex justify-between items-start">
                      <div>
                        <p className="font-bold text-lg text-gray-800 leading-tight">{item.name}</p>
                        {item.options && <p className="text-sm text-gray-500 mt-1 bg-gray-100 inline-block px-2 py-1 rounded-md">{item.options.temperature} / {item.options.size} {item.options.shot > 0 && `/ 샷 ${item.options.shot}추가`}</p>}
                      </div>
                      <span className="font-black text-xl text-white bg-[#D8B868] px-3 py-1 rounded-lg ml-2 shrink-0">{item.quantity}개</span>
                    </div>
                  ))}
                </div>
                <div className="p-4 border-t border-gray-100 bg-gray-50">
                  <button onClick={() => completeOrder(order.id)} className="w-full py-4 bg-[#224E48] hover:bg-[#1A3F3A] text-white font-black text-xl rounded-xl shadow-md transition-all active:scale-95">제조 완료</button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* 2. 매출 통계 탭 (복구 완료!) */}
      {activeTab === 'stats' && (
        <div className="flex flex-col gap-6 animate-in fade-in duration-300">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-2xl shadow-sm border-l-8 border-[#D8B868]"><p className="text-gray-500 font-bold mb-2">오늘 총 매출</p><h2 className="text-4xl font-black text-gray-800">{totalRevenue.toLocaleString()}<span className="text-2xl ml-1">원</span></h2></div>
            <div className="bg-white p-6 rounded-2xl shadow-sm border-l-8 border-[#224E48]"><p className="text-gray-500 font-bold mb-2">오늘 판매된 건수</p><h2 className="text-4xl font-black text-gray-800">{completedOrders.length}<span className="text-2xl ml-1">건</span></h2></div>
            <div className="bg-white p-6 rounded-2xl shadow-sm border-l-8 border-[#F47373]"><p className="text-gray-500 font-bold mb-2">대기 중인 밀린 주문</p><h2 className="text-4xl font-black text-gray-800">{waitingOrders.length}<span className="text-2xl ml-1">건</span></h2></div>
          </div>
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-200">
            <h3 className="text-2xl font-bold text-gray-800 mb-6">🏆 오늘의 인기 메뉴 Top 3</h3>
            {popularItems.length === 0 ? (
              <p className="text-gray-400 font-medium">아직 판매된 메뉴가 없습니다.</p>
            ) : (
              <div className="flex flex-col gap-4">
                {popularItems.map(([name, count], index) => (
                  <div key={name} className="flex items-center gap-4 bg-gray-50 p-4 rounded-xl">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-black text-white text-xl ${index === 0 ? 'bg-[#D8B868]' : index === 1 ? 'bg-gray-400' : 'bg-yellow-700'}`}>{index + 1}</div>
                    <div className="flex-1"><p className="font-bold text-xl text-gray-800">{name}</p></div>
                    <div className="font-black text-2xl text-[#224E48]">{count}잔</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. 메뉴 관리 (CRUD) 탭 */}
      {activeTab === 'menus' && (
        <div className="flex flex-col lg:flex-row gap-8 animate-in fade-in duration-300">
          <div className="flex-[2] bg-white p-6 rounded-2xl shadow-sm border border-gray-200">
            <div className="flex justify-between items-center mb-6 border-b pb-4">
              <h3 className="text-2xl font-bold text-gray-800">📋 등록된 메뉴 목록</h3>
              {menus.length === 0 && (
                <button onClick={loadDefaultMenus} disabled={isSeeding} className="bg-[#D8B868] text-white px-4 py-2 rounded-lg font-bold hover:brightness-105 transition-all disabled:opacity-60">{isSeeding ? '세팅 중...' : '기본 메뉴 세팅하기 (8종)'}</button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {menus.map(menu => (
                <div key={menu.id} className={`p-4 rounded-xl border-2 transition-all flex items-start gap-4 ${menu.isSoldOut ? 'border-red-200 bg-red-50/30' : 'border-gray-100 bg-gray-50'}`}>
                  <div className="w-24 h-24 rounded-lg bg-gray-100 overflow-hidden border border-gray-200 flex-shrink-0">
                    {menu.imageUrl ? <img src={menu.imageUrl} alt={menu.name} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-gray-300 text-xs">NO IMG</div>}
                  </div>
                  <div className="flex-1 flex flex-col justify-between h-full">
                    <div>
                      <div className="flex justify-between items-start mb-1">
                        <span className="text-xs font-bold text-[#224E48] bg-[#224E48]/10 px-2 py-1 rounded-md uppercase">{menu.category}</span>
                        {menu.isSoldOut && <span className="text-xs font-bold text-red-500 bg-red-100 px-2 py-1 rounded-md">품절됨</span>}
                      </div>
                      <p className={`text-xl font-bold ${menu.isSoldOut ? 'text-gray-400 line-through' : 'text-gray-800'}`}>{menu.name}</p>
                      <p className={`text-lg font-bold mt-1 ${menu.isSoldOut ? 'text-gray-400' : 'text-[#224E48]'}`}>{menu.price.toLocaleString()}원</p>
                    </div>
                    <div className="flex gap-2 mt-3 pt-3 border-t border-gray-200/50">
                      <button onClick={() => toggleSoldOut(menu.id, menu.isSoldOut)} className={`flex-1 py-2 rounded-lg font-bold text-sm ${menu.isSoldOut ? 'bg-green-100 text-green-700 hover:bg-green-200' : 'bg-red-100 text-red-600 hover:bg-red-200'}`}>{menu.isSoldOut ? '품절 해제' : '품절 처리'}</button>
                      <button onClick={() => deleteMenu(menu)} className="px-3 py-2 bg-gray-200 text-gray-600 rounded-lg font-bold text-sm hover:bg-gray-300">삭제</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex-1 bg-[#224E48] p-6 rounded-2xl shadow-lg h-fit sticky top-8 z-10">
            <h3 className="text-2xl font-bold text-[#FAF5E8] mb-6">✨ 신규 메뉴 등록</h3>
            <form onSubmit={handleAddMenu} className="flex flex-col gap-4">
              <div>
                <label className="text-[#D8B868] font-bold text-sm mb-1 block">메뉴 이미지 (필수)</label>
                <input type="file" accept="image/*" onChange={handleFileChange} ref={fileInputRef} className="w-full text-sm text-[#FAF5E8] file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-bold file:bg-[#FAF5E8] file:text-[#224E48] hover:file:bg-[#D8B868]" />
                {imagePreview && <div className="mt-3 w-32 h-32 rounded-lg bg-gray-100 overflow-hidden border-2 border-[#D8B868] shadow-inner"><img src={imagePreview} alt="프리뷰" className="w-full h-full object-cover" /></div>}
              </div>
              <div>
                <label className="text-[#D8B868] font-bold text-sm mb-1 block">카테고리</label>
                <select value={newMenu.category} onChange={e => setNewMenu({...newMenu, category: e.target.value as Category})} className="w-full p-3 rounded-xl bg-white text-gray-800 font-bold outline-none">
                  <option value="coffee">커피</option><option value="beverage">음료</option><option value="tea">티</option><option value="dessert">디저트</option>
                </select>
              </div>
              <div>
                <label className="text-[#D8B868] font-bold text-sm mb-1 block">메뉴 이름</label>
                <input type="text" value={newMenu.name} onChange={e => setNewMenu({...newMenu, name: e.target.value})} placeholder="예) 딸기 스무디" className="w-full p-3 rounded-xl bg-white text-gray-800 font-bold outline-none"/>
              </div>
              <div>
                <label className="text-[#D8B868] font-bold text-sm mb-1 block">가격 (원)</label>
                <input type="number" value={newMenu.price} onChange={e => setNewMenu({...newMenu, price: e.target.value})} placeholder="예) 4500" className="w-full p-3 rounded-xl bg-white text-gray-800 font-bold outline-none"/>
              </div>
              <button type="submit" disabled={isUploading} className="w-full py-4 mt-2 bg-[#D8B868] text-[#224E48] font-black text-xl rounded-xl shadow-md hover:brightness-110 transition-all active:scale-95 disabled:opacity-70 disabled:cursor-not-allowed">
                {isUploading ? '이미지 업로드 중...' : '새 메뉴 등록하기'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}