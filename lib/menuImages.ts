/**
 * 무료(Spark) 플랜 운영을 위해 Firebase Storage 대신 정적 이미지(public/menus)를 사용합니다.
 * 새 이미지를 추가하려면 public/menus 에 파일을 넣고 이 목록에 등록하세요.
 */
export const PRESET_MENU_IMAGES = [
  { label: '아메리카노', src: '/menus/signature-americano.png' },
  { label: '바닐라 라떼', src: '/menus/vanilla-delight.png' },
  { label: '아인슈페너', src: '/menus/local-einspanner.png' },
  { label: '콜드브루', src: '/menus/decaf-coldbrew.png' },
  { label: '에이드', src: '/menus/hallabong-ade.png' },
  { label: '블랙티', src: '/menus/grapefruit-honey-blacktea.png' },
  { label: '크로플', src: '/menus/plain-croffle.png' },
  { label: '소금빵', src: '/menus/anbutter-saltbread.png' },
] as const;

export const MAX_IMAGE_URL_LENGTH = 500;

/** 프로젝트 내부 정적 이미지 여부 (외부 URL은 next/image 최적화를 건너뜀) */
export const isLocalImage = (src: string): boolean => src.startsWith('/');

/** 허용되는 이미지 주소: 내부 정적 경로 또는 https 외부 URL */
export const isValidImageUrl = (src: string): boolean => {
  if (!src || src.length > MAX_IMAGE_URL_LENGTH) return false;
  if (isLocalImage(src)) return src.startsWith('/menus/');
  try {
    return new URL(src).protocol === 'https:';
  } catch {
    return false;
  }
};
