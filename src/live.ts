import { useEffect, useState } from 'react';

export interface Live {
  checkedAt: string;
  run: { week: string; status: 'running' | 'completed' | 'failed'; total: number; completed: number; startedAt: string; completedAt: string | null } | null;
}

const URL_LIVE = import.meta.env.BASE_URL + 'data/live.json';

/** live.json 을 1분마다 다시 읽는다 (일요일 측정 중엔 GitHub가 10분마다 갱신) */
export function useLive() {
  const [live, setLive] = useState<Live | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () =>
      fetch(URL_LIVE, { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => alive && setLive(j))
        .catch(() => {});
    load();
    const t = setInterval(load, 60_000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);
  return live;
}

export type Phase = { kind: 'counting'; pct: number; done: number; total: number; startedAt: string } | { kind: 'tallying' } | { kind: 'idle' };

/** 방송 자료 주와 측정 상태를 맞춰 지금 단계를 정한다 */
export function phaseOf(live: Live | null, broadcastWeek: string): Phase {
  const r = live?.run;
  if (!r || r.week <= broadcastWeek) return { kind: 'idle' };
  if (r.status === 'running') return { kind: 'counting', pct: r.total ? (r.completed / r.total) * 100 : 0, done: r.completed, total: r.total, startedAt: r.startedAt };
  if (r.status === 'completed') return { kind: 'tallying' };
  return { kind: 'idle' };
}

/** 다음 측정 시작: 일요일 00:10 KST = 토요일 15:10 UTC */
export function nextRun(now = new Date()) {
  const t = new Date(now);
  t.setUTCHours(15, 10, 0, 0);
  t.setUTCDate(t.getUTCDate() + ((6 - t.getUTCDay() + 7) % 7));
  if (t <= now) t.setUTCDate(t.getUTCDate() + 7);
  return t;
}

export function useNow(ms = 1000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}
