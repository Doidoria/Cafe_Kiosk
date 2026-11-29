"use client";

import { useState } from "react";
import type { Category, Menu } from "../../types";
import { addMenu, deleteMenu, seedDefaultMenus, setSoldOut, updateMenu } from "../../lib/menus";
import { PRESET_MENU_IMAGES, MAX_IMAGE_URL_LENGTH, isLocalImage, isValidImageUrl } from "../../lib/menuImages";
import { confirmDialog, toast } from "../../store/useFeedbackStore";

const EMPTY_FORM: { name: string; price: string; category: Category } = { name: '', price: '', category: 'coffee' };

interface MenuFormProps {
  editingMenu: Menu | null;
  onDone: () => void;
}

/** 수정할 메뉴가 바뀌면 key로 다시 마운트해서 폼 초기값을 채운다 */
function MenuForm({ editingMenu, onDone }: MenuFormProps) {
  const isEdit = editingMenu !== null;
  const [form, setForm] = useState(
    editingMenu
      ? { name: editingMenu.name, price: String(editingMenu.price), category: editingMenu.category }
      : EMPTY_FORM
  );
  const [imageUrl, setImageUrl] = useState(editingMenu?.imageUrl ?? '');
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = form.name.trim();
    const price = Number(form.price);
    const image = imageUrl.trim();
    if (!name || name.length > 30) return toast.error('메뉴 이름은 1~30자로 입력해 주세요.');
    if (!Number.isInteger(price) || price <= 0 || price > 100000) return toast.error('가격은 1~100,000원 사이의 정수로 입력해 주세요.');
    if (!isValidImageUrl(image)) return toast.error('기본 이미지를 고르거나 https:// 이미지 주소를 입력해 주세요.');

    setIsSaving(true);
    try {
      const input = { name, price, category: form.category, imageUrl: image };
      if (editingMenu) {
        await updateMenu(editingMenu.id, input);
        toast.success(`${name} 메뉴를 수정했습니다.`);
      } else {
        await addMenu(input);
        toast.success(`${name} 메뉴를 등록했습니다.`);
      }
      setForm(EMPTY_FORM);
      setImageUrl('');
      onDone();
    } catch (error) {
      console.error(error);
      toast.error(isEdit ? '메뉴 수정 중 오류가 발생했습니다.' : '메뉴 등록 중 오류가 발생했습니다.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex-1 bg-brand p-6 rounded-2xl shadow-lg h-fit sticky top-8 z-10">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-2xl font-bold text-cream">{isEdit ? '메뉴 수정' : '신규 메뉴 등록'}</h3>
        {isEdit && (
          <button type="button" onClick={onDone} className="text-sm font-bold text-cream/70 hover:text-cream">
            수정 취소
          </button>
        )}
      </div>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label className="text-accent font-bold text-sm mb-2 block">메뉴 이미지 (필수)</label>
          <div className="grid grid-cols-4 gap-2">
            {PRESET_MENU_IMAGES.map((preset) => (
              <button
                key={preset.src}
                type="button"
                onClick={() => setImageUrl(preset.src)}
                className={`rounded-lg overflow-hidden border-2 bg-white transition-all ${imageUrl === preset.src ? 'border-accent ring-2 ring-accent' : 'border-transparent opacity-80 hover:opacity-100'}`}
              >
                <img src={preset.src} alt={preset.label} className="w-full aspect-square object-cover" />
                <span className="block text-[11px] font-bold text-gray-600 py-1">{preset.label}</span>
              </button>
            ))}
          </div>
          <input
            type="url"
            // 기본 이미지(/menus/...)는 상대 경로라 url 입력칸에 넣으면 브라우저 검증에 걸리므로 외부 주소만 표시
            value={isLocalImage(imageUrl) ? '' : imageUrl}
            maxLength={MAX_IMAGE_URL_LENGTH}
            onChange={e => setImageUrl(e.target.value)}
            placeholder="또는 이미지 주소 입력 (https://...)"
            className="w-full mt-3 p-3 rounded-xl bg-white text-gray-800 text-sm font-bold outline-none"
          />
          {isValidImageUrl(imageUrl.trim()) && (
            <div className="mt-3 w-32 h-32 rounded-lg bg-gray-100 overflow-hidden border-2 border-accent shadow-inner">
              <img src={imageUrl.trim()} alt="미리보기" className="w-full h-full object-cover" />
            </div>
          )}
        </div>
        <div>
          <label className="text-accent font-bold text-sm mb-1 block">카테고리</label>
          <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value as Category })} className="w-full p-3 rounded-xl bg-white text-gray-800 font-bold outline-none">
            <option value="coffee">커피</option><option value="beverage">음료</option><option value="tea">티</option><option value="dessert">디저트</option>
          </select>
        </div>
        <div>
          <label className="text-accent font-bold text-sm mb-1 block">메뉴 이름</label>
          <input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="예) 딸기 스무디" className="w-full p-3 rounded-xl bg-white text-gray-800 font-bold outline-none" />
        </div>
        <div>
          <label className="text-accent font-bold text-sm mb-1 block">가격 (원)</label>
          <input type="number" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} placeholder="예) 4500" className="w-full p-3 rounded-xl bg-white text-gray-800 font-bold outline-none" />
        </div>
        <button type="submit" disabled={isSaving} className="w-full py-4 mt-2 bg-accent text-brand font-black text-xl rounded-xl shadow-md hover:brightness-110 transition-all active:scale-95 disabled:opacity-70 disabled:cursor-not-allowed">
          {isSaving ? '저장 중...' : isEdit ? '수정 내용 저장' : '새 메뉴 등록하기'}
        </button>
      </form>
    </div>
  );
}

export default function MenuManager({ menus }: { menus: Menu[] }) {
  const [isSeeding, setIsSeeding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  // 수정 중인 메뉴가 삭제되면 자동으로 등록 모드로 돌아간다
  const editingMenu = menus.find((m) => m.id === editingId) ?? null;

  const handleSeed = async () => {
    if (isSeeding || menus.length > 0) return;
    setIsSeeding(true);
    try {
      await seedDefaultMenus();
      toast.success('기본 메뉴 8종을 등록했습니다.');
    } catch (error) {
      console.error(error);
      toast.error('기본 메뉴 등록 중 오류가 발생했습니다.');
    } finally {
      setIsSeeding(false);
    }
  };

  const handleToggleSoldOut = async (menu: Menu) => {
    try {
      await setSoldOut(menu.id, !menu.isSoldOut);
    } catch (error) {
      console.error(error);
      toast.error('품절 상태를 바꾸지 못했습니다.');
    }
  };

  const handleDelete = async (menu: Menu) => {
    const ok = await confirmDialog({ title: `${menu.name} 메뉴를 삭제할까요?`, message: '삭제한 메뉴는 되돌릴 수 없습니다.', confirmText: '삭제', danger: true });
    if (!ok) return;
    try {
      await deleteMenu(menu.id);
      if (editingId === menu.id) setEditingId(null);
      toast.success('메뉴를 삭제했습니다.');
    } catch (error) {
      console.error(error);
      toast.error('메뉴 삭제 중 오류가 발생했습니다.');
    }
  };

  return (
    <div className="flex flex-col lg:flex-row gap-8">
      <div className="flex-[2] bg-white p-6 rounded-2xl shadow-sm border border-gray-200">
        <div className="flex justify-between items-center mb-6 border-b pb-4">
          <h3 className="text-2xl font-bold text-gray-800">등록된 메뉴 목록</h3>
          {menus.length === 0 && (
            <button onClick={handleSeed} disabled={isSeeding} className="bg-accent text-white px-4 py-2 rounded-lg font-bold hover:brightness-105 transition-all disabled:opacity-60">
              {isSeeding ? '세팅 중...' : '기본 메뉴 세팅하기 (8종)'}
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {menus.map((menu) => (
            <div key={menu.id} className={`p-4 rounded-xl border-2 transition-all flex items-start gap-4 ${editingId === menu.id ? 'border-accent bg-accent/10' : menu.isSoldOut ? 'border-red-200 bg-red-50/30' : 'border-gray-100 bg-gray-50'}`}>
              <div className="w-24 h-24 rounded-lg bg-gray-100 overflow-hidden border border-gray-200 flex-shrink-0">
                {menu.imageUrl ? <img src={menu.imageUrl} alt={menu.name} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-gray-300 text-xs">NO IMG</div>}
              </div>
              <div className="flex-1 flex flex-col justify-between h-full">
                <div>
                  <div className="flex justify-between items-start mb-1">
                    <span className="text-xs font-bold text-brand bg-brand/10 px-2 py-1 rounded-md uppercase">{menu.category}</span>
                    {menu.isSoldOut && <span className="text-xs font-bold text-red-500 bg-red-100 px-2 py-1 rounded-md">품절됨</span>}
                  </div>
                  <p className={`text-xl font-bold ${menu.isSoldOut ? 'text-gray-400 line-through' : 'text-gray-800'}`}>{menu.name}</p>
                  <p className={`text-lg font-bold mt-1 ${menu.isSoldOut ? 'text-gray-400' : 'text-brand'}`}>{menu.price.toLocaleString()}원</p>
                </div>
                <div className="flex gap-2 mt-3 pt-3 border-t border-gray-200/50">
                  <button onClick={() => handleToggleSoldOut(menu)} className={`flex-1 py-2 rounded-lg font-bold text-sm ${menu.isSoldOut ? 'bg-green-100 text-green-700 hover:bg-green-200' : 'bg-red-100 text-red-600 hover:bg-red-200'}`}>
                    {menu.isSoldOut ? '품절 해제' : '품절 처리'}
                  </button>
                  <button onClick={() => setEditingId(menu.id)} className="px-3 py-2 bg-white border border-gray-200 text-gray-700 rounded-lg font-bold text-sm hover:bg-gray-100">수정</button>
                  <button onClick={() => handleDelete(menu)} className="px-3 py-2 bg-gray-200 text-gray-600 rounded-lg font-bold text-sm hover:bg-gray-300">삭제</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <MenuForm key={editingId ?? 'new'} editingMenu={editingMenu} onDone={() => setEditingId(null)} />
    </div>
  );
}
