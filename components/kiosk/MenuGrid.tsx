import Image from "next/image";
import type { Menu } from "../../types";
import { isLocalImage } from "../../lib/menuImages";

interface MenuGridProps {
  menus: Menu[];
  isLoading: boolean;
  onSelect: (menu: Menu) => void;
}

export default function MenuGrid({ menus, isLoading, onSelect }: MenuGridProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4" aria-busy="true">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="bg-white p-5 rounded-2xl border border-gray-100 animate-pulse">
            <div className="w-full h-36 bg-gray-100 rounded-xl mb-4" />
            <div className="h-6 w-2/3 bg-gray-100 rounded mb-4" />
            <div className="h-6 w-1/3 bg-gray-100 rounded" />
          </div>
        ))}
      </div>
    );
  }

  if (menus.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-gray-400">
        <p className="text-xl font-bold mb-2">판매 중인 메뉴가 없습니다</p>
        <p className="text-sm">관리자 화면의 메뉴 관리에서 메뉴를 등록해 주세요.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {menus.map((item) => (
        <button
          key={item.id}
          onClick={() => onSelect(item)}
          disabled={item.isSoldOut}
          className={`bg-white p-5 rounded-2xl shadow-sm transition-all flex flex-col border group relative overflow-hidden
            ${item.isSoldOut ? 'border-gray-200 opacity-60 cursor-not-allowed grayscale' : 'border-gray-100 hover:shadow-xl hover:-translate-y-1 hover:border-accent active:scale-95'}`}
        >
          {item.isSoldOut && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/40 backdrop-blur-[1px]">
              <div className="border-4 border-red-500 text-red-500 font-black text-2xl px-4 py-2 rounded-lg -rotate-12 tracking-widest bg-white/80">SOLD OUT</div>
            </div>
          )}

          <div className="w-full h-36 bg-gray-100 rounded-xl mb-4 relative overflow-hidden border border-gray-100 shadow-inner group-hover:border-accent/50">
            {item.imageUrl ? (
              <Image
                src={item.imageUrl}
                alt={item.name}
                fill
                className="object-cover transition-transform duration-300 group-hover:scale-105"
                sizes="(max-width: 640px) 100vw, (max-width: 1280px) 33vw, 25vw"
                // 외부 URL은 도메인을 미리 등록할 수 없어 원본 그대로 표시
                unoptimized={!isLocalImage(item.imageUrl)}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-gray-300 text-sm font-bold">NO IMAGE</div>
            )}
          </div>
          <div className="flex flex-col items-start w-full">
            <h2 className={`text-xl font-bold tracking-tight ${item.isSoldOut ? 'text-gray-500 line-through' : 'text-gray-800'}`}>{item.name}</h2>
            <div className="w-full border-t border-gray-100 mt-3 pt-3 flex justify-between items-center">
              <p className={`text-xl font-black ${item.isSoldOut ? 'text-gray-500' : 'text-brand'}`}>{item.price.toLocaleString()}원</p>
            </div>
          </div>
        </button>
      ))}
    </div>
  );
}
