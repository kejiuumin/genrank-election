import type { Broadcast, Candidate, District } from './types';

/**
 * 같은 후보 합치기.
 * GenRank.com은 AI가 쓴 이름 그대로 후보를 나누기도 한다 ("BBQ"와 "BBQ (제너시스BBQ)").
 * 그대로 두면 한 브랜드의 의석이 둘로 쪼개져 결과가 틀어진다.
 *
 * 규칙(보수적): 괄호 없는 이름 X가 있을 때, 괄호를 떼고 띄어쓰기·대소문자를 무시하면 X와 같은 이름만 X로 합친다.
 * - "BBQ (제너시스BBQ)" → "BBQ", "카페소삼 (부평)" → "카페 소삼"
 * - 둘 다 괄호가 붙은 "웰치스 제로 (샤인머스캣)" / "(포도)"는 다른 상품일 수 있어 합치지 않는다
 * - 맛·종류가 다른 상품으로 확인된 이름은 KEEP_APART로 따로 둔다
 */
export const KEEP_APART = new Set(['포카칩 (어니언)']);

const hasParen = (name: string) => /[(（]/.test(name);
export const base = (name: string) =>
  name
    .replace(/\s*[(（][^)）]*[)）]\s*/g, '')
    .toLowerCase()
    .replace(/[\s·.,'’"-]/g, '');

export interface Merge {
  name: string;
  aliases: string[];
}

/** 선거구 하나의 후보를 합친다 (제자리에서 바꾼다). 합친 내역을 돌려준다 */
export function mergeAliases(d: District): Merge[] {
  const groups = new Map<string, string[]>();
  for (const [id, name] of Object.entries(d.names)) {
    const k = base(name);
    if (!k) continue;
    groups.set(k, [...(groups.get(k) ?? []), id]);
  }
  const to = new Map<string, string>();
  const merges: Merge[] = [];
  for (const ids of groups.values()) {
    if (ids.length < 2) continue;
    const plain = ids.filter((id) => !hasParen(d.names[id]));
    if (!plain.length) continue;
    const canon = plain[0];
    const aliases = ids.filter((id) => id !== canon && !KEEP_APART.has(d.names[id]));
    if (!aliases.length) continue;
    for (const id of aliases) to.set(id, canon);
    merges.push({ name: d.names[canon], aliases: aliases.map((id) => d.names[id]) });
  }
  if (!to.size) return merges;

  const map = (id: string) => to.get(id) ?? id;
  // 한 투표지에 같은 후보가 두 번 오르면 더 높은 순위 하나만 남긴다
  const dedupe = <T extends { id: string; rank: number }>(ballot: T[]): T[] => {
    const best = new Map<string, T>();
    for (const c of ballot) {
      const m = { ...c, id: map(c.id) };
      const cur = best.get(m.id);
      if (!cur || m.rank < cur.rank) best.set(m.id, m);
    }
    return [...best.values()].sort((a, b) => a.rank - b.rank);
  };
  for (const s of d.stations) s.ballot = dedupe(s.ballot).map((c) => ({ ...c, name: d.names[c.id] ?? c.name }) as Candidate);
  if (d.previous) for (const m of Object.keys(d.previous.ballots)) d.previous.ballots[m] = dedupe(d.previous.ballots[m]);
  if (d.past) d.past = d.past.map((p) => ({ ...p, winner: p.winner ? map(p.winner) : p.winner }));
  return merges;
}

/** 받은 자료 손질: 투표지 이름 채우기, 같은 후보 합치기 */
export function prepare(b: Broadcast) {
  for (const d of b.districts) {
    for (const s of d.stations) for (const c of s.ballot) c.name = d.names[c.id] ?? c.id;
    const merged = mergeAliases(d);
    if (merged.length) d.merged = merged;
  }
  return b;
}
