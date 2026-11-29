import "server-only";

/**
 * IP별 고정 윈도 요청 제한.
 * 서버리스 인스턴스마다 메모리가 따로라 완벽하지 않지만, 한 곳에서 연속으로 보내는 요청은 막을 수 있다.
 * 확실히 막으려면 Redis 같은 공유 저장소가 필요하다.
 */
const hits = new Map<string, { count: number; resetAt: number }>();

export function isRateLimited(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = hits.get(key);

  if (!entry || entry.resetAt <= now) {
    hits.set(key, { count: 1, resetAt: now + windowMs });
    if (hits.size > 1000) {
      for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
    }
    return false;
  }

  entry.count += 1;
  return entry.count > limit;
}
