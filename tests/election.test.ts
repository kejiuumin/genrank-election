import { describe, expect, it } from 'vitest';
import { STATION_COLORS, contrast, inkOn } from '../src/colors';
import { backersOf, byName, callRace, firstPlace, resultOf, seatsOf, tally } from '../src/election';
import { district, MODELS, st } from './fixtures';

const seats = seatsOf(MODELS);

describe('의석', () => {
  it('가중치 × 100, 합계 100석', () => {
    expect(seats).toEqual({ gpt: 25, nb: 23, claude: 19, gemini: 16, go: 9, na: 8 });
    expect(Object.values(seats).reduce((a, b) => a + b, 0)).toBe(100);
  });
});

describe('firstPlace', () => {
  it('공동 1위를 모두 돌려준다', () => expect(firstPlace(st('x', 'a=b>c').ballot)).toEqual(['a', 'b']));
  it('빈 투표지는 빈 배열', () => expect(firstPlace([])).toEqual([]));
});

describe('tally', () => {
  it('1위에게 의석을 몰아주고, 공동 1위는 나눈다', () => {
    const d = district([st('gpt', 'a>b'), st('nb', 'b>a'), st('go', 'a=b')]);
    const s = tally(d.stations, seats, d.names);
    expect(s.map((x) => [x.id, x.seats])).toEqual([
      ['a', 29.5],
      ['b', 27.5],
    ]);
  });
  it('무효(실패·빈 답) 투표소는 의석도 언급도 없다', () => {
    const d = district([st('gpt', '', 'failed'), st('nb', 'b')]);
    expect(tally(d.stations, seats, d.names)).toEqual([{ id: 'b', name: 'B', seats: 23, mentions: 1 }]);
  });
  it('의석이 같으면 언급한 투표소가 많은 쪽이 앞선다', () => {
    const tie = district([st('go', 'a'), st('na', 'b>a'), st('gpt', 'c>a')]);
    // 의석 c 25, a 9, b 8
    expect(tally(tie.stations, seats, tie.names).map((x) => x.id)).toEqual(['c', 'a', 'b']);
    const even = district([st('go', 'a'), st('na', 'b>a'), st('gpt', 'x>b'), st('nb', 'y>a')]);
    // a·b 의석이 9 대 8이 아니게 맞춘다: go(9)→a, na(8)→b … a 9, b 8. 언급은 a 3곳, b 2곳
    const s = tally(even.stations, { go: 8, na: 8, gpt: 25, nb: 23 }, even.names);
    expect(s.find((x) => x.id === 'a')!.seats).toBe(s.find((x) => x.id === 'b')!.seats);
    expect(s.findIndex((x) => x.id === 'a')).toBeLessThan(s.findIndex((x) => x.id === 'b'));
  });
  it('counted개까지만 연 상태를 센다', () => {
    const d = district([st('gpt', 'a'), st('nb', 'b')]);
    expect(tally(d.stations, seats, d.names, 1).map((x) => x.id)).toEqual(['a']);
  });
});

describe('callRace', () => {
  const s = (a: number, b: number) => [
    { id: 'a', name: 'A', seats: a, mentions: 1 },
    { id: 'b', name: 'B', seats: b, mentions: 1 },
  ];
  it('남은 의석을 2위가 다 가져가도 못 뒤집으면 당선 확실', () => expect(callRace(s(50, 10), 30, false)).toBe('likely'));
  it('뒤집힐 수 있으면 개표 중', () => expect(callRace(s(50, 30), 30, false)).toBe('counting'));
  it('정확히 따라잡을 수 있으면 아직 확실 아님', () => expect(callRace(s(40, 10), 30, false)).toBe('counting'));
  it('다 열면 확정', () => expect(callRace(s(1, 0), 0, true)).toBe('confirmed'));
});

describe('resultOf', () => {
  const now = [st('gpt', 'a'), st('nb', 'a'), st('claude', 'b')];
  it('지난주와 같으면 재선, 다르면 교체, 기록 없으면 첫 개표', () => {
    expect(resultOf(district(now), MODELS).kind).toBe('new');
    const hold = district(now, { previous: { week: '2026-12-13', ballots: { gpt: [{ id: 'a', rank: 1 }] } } });
    expect(resultOf(hold, MODELS).kind).toBe('hold');
    const flip = district(now, { previous: { week: '2026-12-13', ballots: { gpt: [{ id: 'b', rank: 1 }] } } });
    const r = resultOf(flip, MODELS);
    expect(r.kind).toBe('flip');
    expect(r.incumbent?.id).toBe('b');
  });
  it('측정 방식 큰 번호가 바뀐 주와는 비교하지 않는다', () => {
    const d = district(now, { previous: { week: '2026-11-29', ballots: { gpt: [{ id: 'b', rank: 1 }] } } });
    expect(resultOf(d, MODELS, { '2026-11-29': '4.3', '2026-12-20': '7.2' }).kind).toBe('new');
  });
  it('싹쓸이는 모든 유효 투표소가 같은 단독 1위일 때만', () => {
    expect(resultOf(district([st('gpt', 'a'), st('nb', 'a>b')]), MODELS).unanimous).toBe(true);
    expect(resultOf(district([st('gpt', 'a'), st('nb', 'a=b')]), MODELS).unanimous).toBe(false);
  });
  it('연임: 연속으로 같은 당선자인 주를 센다', () => {
    const d = district(now, {
      past: [
        { week: '2026-12-13', winner: 'a' },
        { week: '2026-12-06', winner: 'a' },
        { week: '2026-11-29', winner: 'a' },
      ],
    });
    const versions = { '2026-12-13': '7.1', '2026-12-06': '7.0', '2026-11-29': '4.3', '2026-12-20': '7.2' };
    expect(resultOf(d, MODELS, versions).streak).toBe(3); // 4.3 주는 끊는다
    const broken = district(now, { past: [{ week: '2026-12-13', winner: 'b' }, { week: '2026-12-06', winner: 'a' }] });
    expect(resultOf(broken, MODELS, versions).streak).toBe(1);
  });
  it('backersOf: 당선자를 1위로 뽑은 투표소', () => {
    expect(backersOf(resultOf(district(now), MODELS))).toEqual(['gpt', 'nb']);
  });
});

describe('완전 동률', () => {
  it('브라우저 언어 설정과 상관없이 한국어 정렬로 정한다', () => {
    const d = district([st('go', 'z'), st('na', 'y')], {});
    d.names = { z: '교촌치킨', y: 'BBQ' };
    const s = tally(d.stations, { go: 8, na: 8 }, d.names);
    const expected = ['교촌치킨', 'BBQ'].sort((a, b) => a.localeCompare(b, 'ko'));
    expect(s.map((x) => x.name)).toEqual(expected);
    // 기본 정렬(언어 설정 의존)과 다를 수 있다는 점이 버그의 원인이었다
    expect(byName('교촌치킨', 'BBQ')).toBe('교촌치킨'.localeCompare('BBQ', 'ko'));
  });
});

describe('색 대비 (WCAG AA)', () => {
  it('AI 색 위의 글자는 모두 4.5:1 이상', () => {
    for (const c of STATION_COLORS) expect(contrast(c, inkOn(c))).toBeGreaterThanOrEqual(4.5);
  });
});
