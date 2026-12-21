// 브랜드 성적표: 한 브랜드가 여러 질문(선거구)에서 AI(투표소)마다 몇 위를 받았는지 모은다
import { base, KEEP_APART } from './aliases';
import { firstPlace, type Result } from './election';
import type { Model } from './types';

export interface BrandSeat {
  r: Result;
  /** 이 선거구에서 브랜드의 후보 번호 */
  id: string;
  /** 방송 개표(의석) 순위, 1부터 */
  place: number;
  /** AI별 순위. 답에 없으면 null, 무효(답 없음)면 'void' */
  ranks: Record<string, number | null | 'void'>;
}

export interface Brand {
  key: string;
  name: string;
  seats: BrandSeat[];
}

export interface StationScore {
  model: Model;
  /** 유효한 답을 낸 질문 수 */
  valid: number;
  /** 단독·공동 1위 */
  firsts: number;
  /** 2위 이하로 언급 */
  listed: number;
  /** 답에 이름이 없음 */
  missing: number;
  avgRank: number | null;
}

/** 브랜드 묶음 열쇠: 맛·종류가 다른 상품(KEEP_APART)은 괄호까지 포함해 따로 둔다 */
export const brandKey = (name: string) => (KEEP_APART.has(name) ? name.toLowerCase().replace(/\s/g, '') : base(name));

/** 모든 선거구에서 브랜드 목록을 만든다 (선거구마다 후보 번호가 달라 이름으로 맞춘다) */
export function brandIndex(results: Result[]): Map<string, Brand> {
  const out = new Map<string, Brand>();
  const names = new Map<string, Map<string, number>>();
  for (const r of results) {
    const d = r.district;
    const inBallot = new Set(d.stations.flatMap((s) => s.ballot.map((c) => c.id)));
    r.standings.forEach((s, i) => {
      if (!inBallot.has(s.id)) return;
      const key = brandKey(s.name);
      if (!key) return;
      const ranks: BrandSeat['ranks'] = {};
      for (const st of d.stations) {
        if (st.status !== 'ok' || !st.ballot.length) ranks[st.model] = 'void';
        else ranks[st.model] = st.ballot.find((c) => c.id === s.id)?.rank ?? null;
      }
      const b = out.get(key) ?? { key, name: s.name, seats: [] };
      // 같은 질문에 같은 브랜드가 두 번 잡히면(합치지 못한 변형) 더 높은 쪽만
      if (!b.seats.some((x) => x.r === r)) b.seats.push({ r, id: s.id, place: i + 1, ranks });
      out.set(key, b);
      const n = names.get(key) ?? new Map<string, number>();
      n.set(s.name, (n.get(s.name) ?? 0) + 1);
      names.set(key, n);
    });
  }
  // 표시 이름: 가장 많이 쓰인 이름 (같으면 괄호 없는 쪽)
  for (const [key, b] of out) {
    const n = [...names.get(key)!.entries()].sort((a, c) => c[1] - a[1] || Number(/[(（]/.test(a[0])) - Number(/[(（]/.test(c[0])));
    b.name = n[0][0];
  }
  return out;
}

/** AI별 성적 */
export function stationScores(brand: Brand, models: Model[]): StationScore[] {
  return models.map((model) => {
    let valid = 0, firsts = 0, listed = 0, missing = 0, sum = 0, n = 0;
    for (const s of brand.seats) {
      const v = s.ranks[model.id];
      if (v === undefined || v === 'void') continue;
      valid++;
      if (v === null) missing++;
      else {
        const st = s.r.district.stations.find((x) => x.model === model.id)!;
        if (firstPlace(st.ballot).includes(s.id)) firsts++;
        else listed++;
        sum += v;
        n++;
      }
    }
    return { model, valid, firsts, listed, missing, avgRank: n ? sum / n : null };
  });
}

/** 브랜드 이름으로 찾기 */
export function findBrands(index: Map<string, Brand>, q: string, limit = 5): Brand[] {
  const k = brandKey(q);
  if (!k) return [];
  return [...index.values()]
    .filter((b) => b.key.includes(k))
    .sort((a, c) => Number(c.key === k) - Number(a.key === k) || c.seats.length - a.seats.length)
    .slice(0, limit);
}
