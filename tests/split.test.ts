import { describe, expect, it } from 'vitest';
// @ts-expect-error 스크립트는 JS
import { lighten } from '../scripts/split.mjs';

const U1 = '11111111-1111-1111-1111-111111111111';
const U2 = '22222222-2222-2222-2222-222222222222';
const full = {
  week: '2026-12-20',
  districts: [
    {
      slug: 'chicken',
      week: '2026-12-20',
      names: { [U1]: 'BBQ', [U2]: 'bhc', unused: '안 쓰는 이름' },
      previous: { week: '2026-12-13', ballots: { gpt: [{ id: U2, rank: 1 }] } },
      past: [{ week: '2026-12-13', winner: U2 }],
      stations: [
        { model: 'gpt', status: 'ok', ballot: [{ id: U1, name: 'BBQ', rank: 1 }, { id: U2, name: 'bhc', rank: 2 }], text: '답변', citations: [{ domain: 'blog.naver.com', type: 'portal' }] },
        { model: 'na', status: 'failed', ballot: [], text: '', citations: [] },
      ],
    },
  ],
};

describe('lighten', () => {
  const { light, details } = lighten(full);
  const d = light.districts[0];
  it('답변 원문과 출처는 상세 파일로 떼어 낸다', () => {
    expect(d.stations[0].text).toBeUndefined();
    expect(d.stations[0].cites).toBe(1);
    expect(details[0].stations.gpt).toEqual({ text: '답변', citations: [{ domain: 'blog.naver.com', type: 'portal', url: null }] });
  });
  it('UUID를 짧은 번호로 바꾸되 투표지·지난주·역대 기록이 같은 번호를 가리킨다', () => {
    const [a, b] = d.stations[0].ballot.map((c: { id: string }) => c.id);
    expect([a, b]).toEqual(['0', '1']);
    expect(d.previous.ballots.gpt[0].id).toBe(b);
    expect(d.past[0].winner).toBe(b);
    expect(d.names).toEqual({ 0: 'BBQ', 1: 'bhc' });
  });
  it('AI별 출처 습관을 집계한다', () => {
    expect(light.profiles.gpt).toMatchObject({ answers: 1, ok: 1, cites: 1, types: { portal: 1 }, domains: [{ domain: 'blog.naver.com', n: 1 }] });
    expect(light.profiles.na).toMatchObject({ answers: 1, ok: 0, cites: 0 });
  });
  it('원본을 바꾸지 않는다', () => expect(full.districts[0].stations[0].text).toBe('답변'));
});
