// 속보 자막: 전부 이번 주 데이터에서 계산한 사실만 쓴다
import type { Result } from './election';
import type { Broadcast } from './types';

export interface Headline {
  tag: '속보' | '이변' | '싹쓸이' | '초접전' | '광역' | '공지' | '장기집권';
  text: string;
  href?: string;
}

const short = (t: string) => (t.length > 22 ? t.slice(0, 21) + '…' : t);

export function headlines(b: Broadcast, results: Result[]): Headline[] {
  const out: Headline[] = [];
  for (const p of b.provinces) {
    const top = p.ranking[0];
    if (top && top.previousRank && top.previousRank !== 1) {
      out.push({ tag: '광역', text: `${p.nickname}(${p.name}) 1위 교체 — ${top.name}, ${top.previousRank}위에서 1위로`, href: `#/p/${p.key}` });
    }
  }
  for (const r of results) {
    const href = `#/d/${r.district.slug}`;
    const q = `「${short(r.district.text)}」`;
    if (!r.winner) continue;
    if (r.kind === 'flip' && r.incumbent) {
      out.push({ tag: '이변', text: `${q} ${r.winner.name} 당선, 현역 ${r.incumbent.name} 낙선`, href });
    } else if (r.streak >= 4) {
      out.push({ tag: '장기집권', text: `${q} ${r.winner.name}, ${r.streak}주 연속 당선 (${r.streak}선)`, href });
    } else if (r.unanimous) {
      out.push({ tag: '싹쓸이', text: `${q} ${r.winner.name}, 투표소 6곳 1위 독식`, href });
    } else if (r.margin > 0 && r.margin <= 8) {
      out.push({ tag: '초접전', text: `${q} ${r.winner.name}, ${r.standings[1]?.name}에 ${r.margin.toFixed(0)}석 차 신승`, href });
    }
  }
  if (b.methodology.next) {
    out.push({
      tag: '공지',
      text: `선거법 개정 예고 — 측정 방식 ${b.methodology.current.version} → ${b.methodology.next.version}, ${b.methodology.next.effective_from} 시행`,
      href: '#/law',
    });
  }
  const order = { 광역: 0, 이변: 1, 장기집권: 2, 싹쓸이: 3, 초접전: 4, 속보: 5, 공지: 6 };
  return out.sort((a, b2) => order[a.tag] - order[b2.tag]);
}
