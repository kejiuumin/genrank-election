import { modelLabel, stationLabel } from '../data';
import { firstPlace, seatsOf, type Result } from '../election';
import { STATION_COLORS } from '../colors';
import type { Broadcast } from '../types';

/** 출처 유형(GenRank.com 분류)을 7묶음으로 */
const GROUPS: { key: string; label: string; color: string; types: string[]; nick: string }[] = [
  { key: 'dir', label: '지도·맛집 목록', color: '#2f9e44', types: ['directory'], nick: '지도·목록파' },
  { key: 'portal', label: '포털·블로그', color: '#03c75a', types: ['portal'], nick: '블로그파' },
  { key: 'social', label: 'SNS·영상', color: '#e64980', types: ['social'], nick: '유튜브·SNS파' },
  { key: 'comm', label: '커뮤니티', color: '#f59f00', types: ['community'], nick: '커뮤니티파' },
  { key: 'media', label: '언론·공공·백과', color: '#4c7dff', types: ['media', 'public', 'reference'], nick: '언론·공공파' },
  { key: 'shop', label: '쇼핑', color: '#ae3ec9', types: ['shopping'], nick: '쇼핑파' },
  { key: 'other', label: '기타 웹사이트', color: '#868e96', types: ['other'], nick: '잡식파' },
];

export default function AiView({ b, results }: { b: Broadcast; results: Result[] }) {
  const seats = seatsOf(b.models);
  const cards = b.models.map((m, i) => {
    let hit = 0;
    let alone = 0;
    let voted = 0;
    for (const r of results) {
      const st = r.district.stations.find((s) => s.model === m.id);
      if (!st || st.status !== 'ok' || !st.ballot.length) continue;
      voted++;
      const mine = firstPlace(st.ballot);
      if (r.winner && mine.includes(r.winner.id)) hit++;
      const others = r.district.stations.filter((s) => s.model !== m.id && s.status === 'ok').flatMap((s) => firstPlace(s.ballot));
      if (!mine.some((id) => others.includes(id))) alone++;
    }
    const p = b.profiles?.[m.id];
    const groups = GROUPS.map((g) => ({ ...g, n: g.types.reduce((s, t) => s + (p?.types[t] ?? 0), 0) }));
    const totalCites = groups.reduce((s, g) => s + g.n, 0);
    // 별명: '기타'를 뺀 가장 많은 유형. 20%도 안 되면 잡식파
    const top = [...groups].filter((g) => g.key !== 'other').sort((a, c) => c.n - a.n)[0];
    const main = top && totalCites && top.n / totalCites >= 0.2 ? top : { ...GROUPS[GROUPS.length - 1], n: totalCites };
    return {
      m,
      color: STATION_COLORS[i % STATION_COLORS.length],
      seats: seats[m.id] ?? 0,
      hitPct: voted ? (hit / voted) * 100 : 0,
      alonePct: voted ? (alone / voted) * 100 : 0,
      invalid: p ? p.answers - p.ok : 0,
      answers: p?.answers ?? voted,
      avgCites: p && p.answers ? p.cites / p.answers : 0,
      groups,
      totalCites,
      main,
      domains: p?.domains ?? [],
    };
  });

  const biggest = [...cards].sort((a, c) => c.seats - a.seats)[0];
  return (
    <div className="aiview">
      <a href="#/" className="back">‹ 총선 개표 현황</a>
      <p className="kicker">투표소 성향 분석 · 총선·지방선거 {results.length}개 선거구</p>
      <h1>
        어느 AI 말을 믿을까?
        <br />
        <span>투표소 6곳의 성향표</span>
      </h1>
      <p className="sub">
        이번 주 모든 선거구에서 각 AI가 누구를 1위로 꼽았고, 무엇을 근거로 댔는지 모았습니다. 출처 유형은 GenRank.com 분류를 7가지로 묶은 것입니다.
      </p>

      <div className="legend">
        {GROUPS.map((g) => (
          <span key={g.key} className="lg" style={{ ['--c' as string]: g.color }}>
            {g.label}
          </span>
        ))}
      </div>

      <div className="ai-grid">
        {cards.map((c) => (
          <article key={c.m.id} className="ai-card" style={{ borderTopColor: c.color }}>
            <header>
              <h2>{stationLabel(c.m.id)}</h2>
              <span className="ai-seat">{c.seats}석</span>
            </header>
            <p className="ai-nick">
              출처로 본 별명: <b>{c.main.n ? c.main.nick : '출처 없음'}</b>
            </p>
            <dl>
              <div>
                <dt>민심 적중률</dt>
                <dd>
                  {c.hitPct.toFixed(0)}%
                  <small>이 AI의 1위가 당선된 비율</small>
                </dd>
              </div>
              <div>
                <dt>나 홀로 1위</dt>
                <dd>
                  {c.alonePct.toFixed(0)}%
                  <small>다른 AI는 아무도 1위로 안 꼽은 후보</small>
                </dd>
              </div>
              <div>
                <dt>답 한 번에 출처</dt>
                <dd>
                  {c.avgCites.toFixed(1)}개
                  <small>무효(답 없음) {c.invalid}곳 / {c.answers}곳</small>
                </dd>
              </div>
            </dl>
            <div className="stack" role="img" aria-label={c.groups.map((g) => `${g.label} ${g.n}`).join(', ')}>
              {c.groups
                .filter((g) => g.n)
                .map((g) => (
                  <i key={g.key} style={{ flex: g.n, background: g.color }} title={`${g.label} ${((g.n / c.totalCites) * 100).toFixed(0)}%`} />
                ))}
            </div>
            <p className="stack-cap">
              {c.groups
                .filter((g) => g.n)
                .sort((a, d) => d.n - a.n)
                .slice(0, 3)
                .map((g) => `${g.label} ${((g.n / c.totalCites) * 100).toFixed(0)}%`)
                .join(' · ')}
            </p>
            <h3>자주 인용한 곳</h3>
            <ol className="domains">
              {c.domains.slice(0, 4).map((d) => (
                <li key={d.domain}>
                  <span>{d.domain}</span>
                  <b>{d.n}회</b>
                </li>
              ))}
            </ol>
          </article>
        ))}
      </div>
      <p className="rule">
        적중률·나 홀로 1위는 이 방송의 개표 규칙으로 계산했습니다. {modelLabel(biggest?.m.id ?? '')} 투표소가 의석이 가장 많아 적중률이 높게 나오기 쉽습니다 —{' '}
        <a href="#/reform">1 AI 1표로 바꿔 보기 ›</a> 출처: GenRank.com
      </p>
    </div>
  );
}
