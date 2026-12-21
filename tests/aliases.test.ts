import { describe, expect, it } from 'vitest';
import { mergeAliases } from '../src/aliases';
import type { District } from '../src/types';

const mk = (names: Record<string, string>, ballots: [string, number][][], prev?: [string, number][]): District => ({
  slug: 's',
  province: 'p',
  text: 'q',
  week: 'w',
  methodologyVersion: '7.2',
  names,
  stations: ballots.map((b, i) => ({ model: `m${i}`, measuredAt: '', status: 'ok', cites: 0, ballot: b.map(([id, rank]) => ({ id, rank, name: names[id] })) })),
  previous: prev ? { week: 'w0', ballots: { m0: prev.map(([id, rank]) => ({ id, rank })) } } : null,
  past: [{ week: 'w0', winner: 'b' }],
});

describe('같은 후보 합치기', () => {
  it('괄호 붙은 이름을 괄호 없는 이름으로 합치고, 한 투표지에선 높은 순위만 남긴다', () => {
    const d = mk({ a: 'BBQ', b: 'BBQ (제너시스BBQ)', c: 'bhc' }, [[['b', 1], ['c', 2], ['a', 3]], [['a', 1]]], [['b', 1]]);
    expect(mergeAliases(d)).toEqual([{ name: 'BBQ', aliases: ['BBQ (제너시스BBQ)'] }]);
    expect(d.stations[0].ballot.map((c) => [c.id, c.rank, c.name])).toEqual([['a', 1, 'BBQ'], ['c', 2, 'bhc']]);
    expect(d.previous!.ballots.m0[0].id).toBe('a');
    expect(d.past![0].winner).toBe('a');
  });
  it('띄어쓰기·대소문자 차이도 같은 후보', () => {
    const d = mk({ a: '카페 소삼', b: '카페소삼 (부평)' }, [[['b', 1]]]);
    expect(mergeAliases(d)).toHaveLength(1);
  });
  it('둘 다 괄호가 붙은 변형(맛·종류)은 합치지 않는다', () => {
    const d = mk({ a: '웰치스 제로 (샤인머스캣)', b: '웰치스 제로 (포도)' }, [[['a', 1], ['b', 2]]]);
    expect(mergeAliases(d)).toEqual([]);
    expect(d.stations[0].ballot).toHaveLength(2);
  });
  it('예외표에 있는 다른 상품은 합치지 않는다', () => {
    const d = mk({ a: '포카칩', b: '포카칩 (어니언)' }, [[['a', 1], ['b', 2]]]);
    expect(mergeAliases(d)).toEqual([]);
  });
});

import { josa } from '../src/josa';
describe('조사', () => {
  it('받침과 영문·숫자 끝소리에 맞는 조사를 고른다', () => {
    expect(josa('나랑드 사이다 제로', '을', '를')).toBe('를');
    expect(josa('스타벅스', '을', '를')).toBe('를');
    expect(josa('농심 신라면', '을', '를')).toBe('을');
    expect(josa('BBQ', '을', '를')).toBe('를');
    expect(josa('뉴발란스 530', '을', '를')).toBe('을');
    expect(josa('포카칩 (어니언)', '을', '를')).toBe('을');
  });
});
