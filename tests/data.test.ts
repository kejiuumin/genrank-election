import { afterEach, describe, expect, it, vi } from 'vitest';
import { chosenWeek, loadBroadcast } from '../src/data';
import { cardSummary } from '../src/card';

const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body });
const broken = { ok: false, status: 500, json: async () => ({}) };

afterEach(() => vi.unstubAllGlobals());

describe('loadBroadcast', () => {
  it('최신 주 자료가 계속 실패하면 그 전 주 자료로 방송한다', async () => {
    const prev = { week: '2026-12-13', districts: [{ names: { 0: 'BBQ' }, stations: [{ ballot: [{ id: '0', rank: 1 }] }] }] };
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.endsWith('index.json')) return ok({ latest: '2026-12-20', weeks: ['2026-12-20', '2026-12-13'] });
        if (url.includes('2026-12-20')) return broken;
        return ok(prev);
      }),
    );
    vi.useFakeTimers();
    const pending = loadBroadcast();
    await vi.runAllTimersAsync(); // 재시도 대기 시간을 건너뛴다
    const b = await pending;
    vi.useRealTimers();
    expect(b.week).toBe('2026-12-13');
    expect(b.districts[0].stations[0].ballot[0].name).toBe('BBQ'); // 이름을 채워 준다
  });
});

describe('cardSummary', () => {
  it('공동 1위도 후보 하나하나로 센다', () => expect(cardSummary(6, 5, false)).toBe('같은 질문, AI 6곳이 1위로 꼽은 후보만 5명'));
  it('싹쓸이', () => expect(cardSummary(6, 1, true)).toBe('AI 6곳이 모두 같은 후보를 1위로 골랐다'));
});

describe('chosenWeek', () => {
  it('?week=YYYY-MM-DD만 받는다', () => {
    expect(chosenWeek('?week=2026-12-20')).toBe('2026-12-20');
    expect(chosenWeek('?week=../../etc')).toBeUndefined();
    expect(chosenWeek('')).toBeUndefined();
  });
});
