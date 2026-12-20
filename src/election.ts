// 개표 규칙 (이 방송이 정한 규칙이며 GenRank.com 공식 점수가 아니다)
// - 투표소(AI)마다 선거인단 의석이 있다: GenRank.com이 공개한 AI별 가중치 × 100
// - 투표소는 자기 답의 1순위 후보에게 의석을 모두 준다. 1순위가 여럿이면 똑같이 나눈다
// - 득표(언급)는 그 후보를 답에 넣은 투표소 수. 의석이 같으면 득표가 많은 쪽이 앞선다
// - 답이 비었거나 실패한 투표소는 무효(의석 미배분)
import type { District, Model, Station } from './types';

export interface Standing {
  id: string;
  name: string;
  seats: number;
  mentions: number;
}

/**
 * 의석·언급까지 같으면 이름순. 보는 사람 브라우저의 언어 설정에 따라 순서가 달라지지 않게
 * 한국어 정렬 규칙을 못 박는다 (설정에 맡기면 같은 자료로 당선자가 달라질 수 있음)
 */
export const byName = (a: string, b: string) => a.localeCompare(b, 'ko');

export const seatsOf = (models: Model[]) =>
  Object.fromEntries(models.map((m) => [m.id, Math.round(m.weight * 100)])) as Record<string, number>;

export function firstPlace(ballot: { id: string; rank: number }[]): string[] {
  if (!ballot.length) return [];
  const top = Math.min(...ballot.map((c) => c.rank));
  return ballot.filter((c) => c.rank === top).map((c) => c.id);
}

/** 앞에서부터 counted개 투표소를 연 상태의 집계 */
export function tally(
  stations: Pick<Station, 'model' | 'ballot' | 'status'>[],
  seats: Record<string, number>,
  names: Record<string, string>,
  counted = stations.length,
): Standing[] {
  const map = new Map<string, Standing>();
  const at = (id: string) => {
    let s = map.get(id);
    if (!s) map.set(id, (s = { id, name: names[id] ?? id, seats: 0, mentions: 0 }));
    return s;
  };
  for (const st of stations.slice(0, counted)) {
    if (st.status !== 'ok' || !st.ballot.length) continue;
    for (const c of st.ballot) at(c.id).mentions += 1;
    const winners = firstPlace(st.ballot);
    for (const id of winners) at(id).seats += (seats[st.model] ?? 0) / winners.length;
  }
  return [...map.values()].sort((a, b) => b.seats - a.seats || b.mentions - a.mentions || byName(a.name, b.name));
}

export type Call = 'counting' | 'likely' | 'confirmed';

/** 남은 의석을 2위가 다 가져가도 못 뒤집으면 '당선 확실', 다 열면 '확정' */
export function callRace(standings: Standing[], remainingSeats: number, done: boolean): Call {
  if (done) return 'confirmed';
  const [a, b] = standings;
  if (!a || a.seats === 0) return 'counting';
  return a.seats > (b?.seats ?? 0) + remainingSeats ? 'likely' : 'counting';
}

export interface Result {
  district: District;
  standings: Standing[];
  winner: Standing | null;
  margin: number;
  /** 지난주 같은 규칙으로 뽑은 당선자 (= 현역) */
  incumbent: Standing | null;
  unanimous: boolean;
  kind: 'hold' | 'flip' | 'new';
  /** 연속 당선 주 수 (이번 주 포함). 측정 방식 큰 번호가 같은 주까지만 센다 */
  streak: number;
  /** 비교 가능한 지난 주 당선자들, 최근 주부터 */
  past: { week: string; winner: string | null; name: string }[];
}

export function resultOf(d: District, models: Model[], weekVersions: Record<string, string> = {}): Result {
  const seats = seatsOf(models);
  const standings = tally(d.stations, seats, d.names);
  const winner = standings[0] ?? null;
  const margin = winner ? winner.seats - (standings[1]?.seats ?? 0) : 0;
  let incumbent: Standing | null = null;
  const major = (v?: string) => v?.split('.')[0];
  const comparable = d.previous && major(weekVersions[d.previous.week] ?? d.methodologyVersion) === major(d.methodologyVersion);
  if (d.previous && comparable) {
    const prevStations = Object.entries(d.previous.ballots).map(([model, ballot]) => ({
      model,
      status: 'ok' as const,
      ballot: ballot.map((b) => ({ ...b, name: d.names[b.id] ?? b.id })),
    }));
    incumbent = tally(prevStations, seats, d.names)[0] ?? null;
  }
  const firsts = d.stations.filter((s) => s.status === 'ok' && s.ballot.length).map((s) => firstPlace(s.ballot).join('|'));
  const unanimous = firsts.length > 1 && firsts.every((f) => f === firsts[0]) && !firsts[0].includes('|');
  const kind = !incumbent ? 'new' : incumbent.id === winner?.id ? 'hold' : 'flip';
  const past = (d.past ?? [])
    .filter((p) => major(weekVersions[p.week] ?? d.methodologyVersion) === major(d.methodologyVersion))
    .map((p) => ({ ...p, name: p.winner ? (d.names[p.winner] ?? p.winner) : '무효' }));
  let streak = winner ? 1 : 0;
  if (winner) for (const p of past) if (p.winner === winner.id) streak++; else break;
  return { district: d, standings, winner, margin, incumbent, unanimous, kind, streak, past };
}

/** 당선자를 1위로 뽑은 투표소들. 2곳 이상이면 합의 당선, 1곳이면 그 AI가 혼자 정한 셈 */
export function backersOf(r: Result): string[] {
  if (!r.winner) return [];
  return r.district.stations.filter((s) => s.status === 'ok' && firstPlace(s.ballot).includes(r.winner!.id)).map((s) => s.model);
}
