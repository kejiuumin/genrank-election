// '이 결과, 얼마나 믿을까': 합의 · 근거 · 최신성을 하나의 점수로 합치지 않고 따로 보여 준다
import { firstPlace, type Result } from './election';
import { groupOf } from './sources';
import type { Citation, DistrictDetail } from './types';

export interface Evidence {
  /** 당선자를 1위로 꼽은 AI */
  backers: string[];
  /** 그 AI들이 인용한 서로 다른 사이트 수 */
  domains: number;
  /** 2곳 이상의 AI가 함께 인용한 사이트 */
  shared: { domain: string; by: number }[];
  /** 출처 유형 묶음별 인용 수 */
  groups: { label: string; color: string; n: number }[];
  /** 인용이 하나도 없는 AI */
  noCite: string[];
}

export function evidenceOf(result: Result, detail: DistrictDetail): Evidence {
  const w = result.winner?.id;
  const backers = w
    ? result.district.stations.filter((s) => s.status === 'ok' && firstPlace(s.ballot).includes(w)).map((s) => s.model)
    : [];
  const by = new Map<string, Set<string>>();
  const groups = new Map<string, { label: string; color: string; n: number }>();
  const noCite: string[] = [];
  for (const m of backers) {
    const cites: Citation[] = detail.stations[m]?.citations ?? [];
    if (!cites.length) noCite.push(m);
    for (const c of new Map(cites.map((c) => [c.domain, c])).values()) {
      (by.get(c.domain) ?? by.set(c.domain, new Set()).get(c.domain)!).add(m);
      const g = groupOf(c.type);
      const cur = groups.get(g.key) ?? { label: g.label, color: g.color, n: 0 };
      cur.n++;
      groups.set(g.key, cur);
    }
  }
  const shared = [...by.entries()]
    .filter(([, s]) => s.size >= 2)
    .map(([domain, s]) => ({ domain, by: s.size }))
    .sort((a, b) => b.by - a.by || a.domain.localeCompare(b.domain));
  return { backers, domains: by.size, shared, groups: [...groups.values()].sort((a, b) => b.n - a.n), noCite };
}
