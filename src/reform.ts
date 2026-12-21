// 선거제도 개혁 시뮬레이터: 같은 투표지로 규칙만 바꿔 다시 개표한다 (이 방송의 가상 규칙)
import { byName, firstPlace, seatsOf, tally, type Standing } from './election';
import type { District, Model } from './types';

export type RuleKey = 'current' | 'equal' | 'proportional' | 'points' | 'runoff' | 'majority';

export const RULES: { key: RuleKey; name: string; short: string; desc: string }[] = [
  { key: 'current', name: '현행 · 가중 승자독식', short: '현행', desc: '투표소마다 GenRank.com 가중치만큼 의석. 1위가 그 의석을 모두 가져갑니다.' },
  { key: 'equal', name: '1 AI 1표', short: '1AI 1표', desc: '가중치를 없애고 6개 투표소가 똑같이 1표씩. 1위를 가장 많이 받은 후보가 당선.' },
  { key: 'proportional', name: '순위 비례제', short: '비례제', desc: '투표소 의석을 1·2·3위에게 50·30·20%로 나눠 줍니다. 2·3위로 자주 꼽힌 후보가 유리.' },
  {
    key: 'points',
    name: '순위 점수제',
    short: '점수제',
    desc: '1위만 보지 않고 답의 순위 전체를 셉니다. 1위 10점, 2위 9점 … 10위 1점에 투표소 의석을 곱해 더합니다. A가 다섯 AI에서 2위·한 AI에서 1위, B가 다섯 AI에서 1위·한 AI에서 6위면 현행으론 B 압승, 점수제론 동점입니다.',
  },
  { key: 'runoff', name: '결선투표제', short: '결선', desc: '현행대로 개표해 과반이 없으면 1·2위 결선. 각 투표소는 두 후보 중 자기 답에서 더 높은 쪽에 의석을 줍니다.' },
  { key: 'majority', name: '과반 언급제', short: '언급제', desc: '순위는 보지 않고, 가장 많은 투표소의 답에 이름이 오른 후보가 당선 (같으면 현행 의석 순).' },
];

const ok = (d: District) => d.stations.filter((s) => s.status === 'ok' && s.ballot.length);
const sortS = (a: Standing, b: Standing) => b.seats - a.seats || b.mentions - a.mentions || byName(a.name, b.name);

/** 규칙 하나로 선거구 하나를 개표: 정렬된 순위표 */
export function runRule(d: District, models: Model[], rule: RuleKey): Standing[] {
  const seats = seatsOf(models);
  if (rule === 'current') return tally(d.stations, seats, d.names);
  if (rule === 'equal') return tally(d.stations, Object.fromEntries(models.map((m) => [m.id, 1])), d.names);
  const base = tally(d.stations, seats, d.names);
  if (rule === 'majority') return [...base].sort((a, b) => b.mentions - a.mentions || b.seats - a.seats || byName(a.name, b.name));
  if (rule === 'proportional') {
    const share = [0.5, 0.3, 0.2];
    const m = new Map(base.map((s) => [s.id, { ...s, seats: 0 }]));
    for (const st of ok(d)) {
      const ranks = [...new Set(st.ballot.map((c) => c.rank))].sort((a, b) => a - b).slice(0, 3);
      ranks.forEach((r, i) => {
        const ids = st.ballot.filter((c) => c.rank === r).map((c) => c.id);
        for (const id of ids) m.get(id)!.seats += ((seats[st.model] ?? 0) * share[i]) / ids.length;
      });
    }
    return [...m.values()].sort(sortS);
  }
  if (rule === 'points') {
    const m = new Map(base.map((s) => [s.id, { ...s, seats: 0 }]));
    for (const st of ok(d))
      for (const c of st.ballot) {
        const s = m.get(c.id);
        if (s) s.seats += ((seats[st.model] ?? 0) * Math.max(0, 11 - c.rank)) / 10;
      }
    return [...m.values()].sort(sortS);
  }
  // runoff
  const total = ok(d).reduce((s, st) => s + (seats[st.model] ?? 0), 0);
  const [a, b] = base;
  if (!a || !b || a.seats * 2 > total) return base;
  const fin = new Map([a, b].map((s) => [s.id, { ...s, seats: 0 }]));
  for (const st of ok(d)) {
    const ra = st.ballot.find((c) => c.id === a.id)?.rank ?? Infinity;
    const rb = st.ballot.find((c) => c.id === b.id)?.rank ?? Infinity;
    if (ra === Infinity && rb === Infinity) continue;
    const w = seats[st.model] ?? 0;
    if (ra === rb) {
      fin.get(a.id)!.seats += w / 2;
      fin.get(b.id)!.seats += w / 2;
    } else fin.get(ra < rb ? a.id : b.id)!.seats += w;
  }
  return [...[...fin.values()].sort(sortS), ...base.slice(2).map((s) => ({ ...s, seats: 0 }))];
}

/** 당선자를 1위로 뽑은 투표소 (지방선거 '혼자 정함' 판정용) */
export const backersFor = (d: District, winnerId: string | undefined) =>
  winnerId ? ok(d).filter((s) => firstPlace(s.ballot).includes(winnerId)).map((s) => s.model) : [];
