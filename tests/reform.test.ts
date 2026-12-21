import { describe, expect, it } from 'vitest';
import { runRule } from '../src/reform';
import { district, MODELS, st } from './fixtures';

// 현행 의석: a 25(gpt), c 19(claude), b 17(go+na), d 16(gemini) / 1위 표 수: b 2, 나머지 1
const d = district([st('gpt', 'a>b'), st('go', 'b>a'), st('na', 'b>a'), st('claude', 'c>b'), st('gemini', 'd>b')]);

describe('개표 규칙', () => {
  it('현행: 가중 승자독식', () => expect(runRule(d, MODELS, 'current')[0].id).toBe('a'));
  it('1 AI 1표: 1위를 가장 많이 받은 후보', () => expect(runRule(d, MODELS, 'equal')[0].id).toBe('b'));
  it('과반 언급제: 가장 많은 투표소 답에 오른 후보', () => expect(runRule(d, MODELS, 'majority')[0].id).toBe('b'));
  it('비례제: 의석을 1·2·3위에 50·30·20%로 나눈다', () => {
    const s = runRule(district([st('gpt', 'a>b>c')]), MODELS, 'proportional');
    expect(s.map((x) => [x.id, x.seats])).toEqual([
      ['a', 12.5],
      ['b', 7.5],
      ['c', 5],
    ]);
  });
  it('결선: 과반이 없으면 1·2위 중 더 높은 순위에 의석', () => {
    // 1·2위 a(25)·c(19), 과반(43) 미달 → 결선. gpt·go·na는 a를 c보다 위에(c는 답에 없음), claude는 c, gemini는 둘 다 없음
    const r = runRule(d, MODELS, 'runoff');
    expect(r[0].id).toBe('a');
    expect(r[0].seats).toBe(25 + 9 + 8);
  });
  it('결선: 과반이면 1차 결과 그대로', () => {
    const big = district([st('gpt', 'a'), st('nb', 'a'), st('claude', 'b')]);
    expect(runRule(big, MODELS, 'runoff')).toEqual(runRule(big, MODELS, 'current'));
  });
  it('규칙을 바꿔도 투표지는 그대로', () => {
    const before = JSON.stringify(d);
    for (const k of ['equal', 'proportional', 'runoff', 'majority'] as const) runRule(d, MODELS, k);
    expect(JSON.stringify(d)).toBe(before);
  });
});

describe('순위 점수제', () => {
  it('2위·3위까지 점수로 더해 1위만 세는 규칙과 결과가 달라질 수 있다', () => {
    // 현행: a(gpt 25) 승. 점수제: b는 모든 답에 1~2위로 올라 앞선다
    expect(runRule(d, MODELS, 'points')[0].id).toBe('b');
  });
  it('답에 없는 후보는 점수를 받지 않는다', () => {
    const x = district([st('gpt', 'a'), st('go', 'a>b')]);
    const r = runRule(x, MODELS, 'points');
    expect(r[0].id).toBe('a');
    expect(r.find((s) => s.id === 'b')!.seats).toBeLessThan(r[0].seats);
  });
});
