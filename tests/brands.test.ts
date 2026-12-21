import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { brandIndex, findBrands, stationScores } from '../src/brands';
import { prepare } from '../src/aliases';
import { resultOf } from '../src/election';
import type { Broadcast } from '../src/types';

const index = JSON.parse(readFileSync('public/data/index.json', 'utf8')) as { latest: string };
const B = prepare(JSON.parse(readFileSync(`public/data/${index.latest}/broadcast.json`, 'utf8')) as Broadcast);
const R = B.districts.map((d) => resultOf(d, B.models, B.weekVersions));
const IDX = brandIndex(R);

describe('브랜드 성적표', () => {
  it('브랜드 이름 표기가 달라도(공백·대소문자) 같은 브랜드로 찾는다', () => {
    const a = findBrands(IDX, 'bbq', 1)[0];
    expect(a?.name).toMatch(/BBQ/i);
    expect(findBrands(IDX, ' B B Q ', 1)[0]?.key).toBe(a.key);
  });

  it('한 질문에 한 번만 센다', () => {
    for (const b of IDX.values()) expect(new Set(b.seats.map((s) => s.r)).size).toBe(b.seats.length);
  });

  it('방송 1위로 센 질문은 실제 그 선거구 당선자다', () => {
    for (const b of IDX.values())
      for (const s of b.seats.filter((x) => x.place === 1)) expect(s.r.winner?.id).toBe(s.id);
  });

  it('AI별 1위·언급·없음을 더하면 그 AI가 답한 질문 수다', () => {
    const b = findBrands(IDX, 'bbq', 1)[0];
    for (const s of stationScores(b, B.models)) expect(s.firsts + s.listed + s.missing).toBe(s.valid);
  });

  it('없는 브랜드나 빈 검색어는 결과가 없다', () => {
    expect(findBrands(IDX, '존재하지않는브랜드xyz')).toEqual([]);
    expect(findBrands(IDX, '   ')).toEqual([]);
  });
});
