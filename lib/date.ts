const TIME_ZONE = 'Asia/Seoul';

/** 기기 시간대와 무관하게 한국 기준 날짜 키(YYYY-MM-DD)를 반환 */
export const getDateKey = (date: Date = new Date()): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);

export const getTimeLabel = (date: Date = new Date()): string =>
  date.toLocaleTimeString('ko-KR', { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit', second: '2-digit' });
