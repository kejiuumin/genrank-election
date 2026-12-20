import { modelLabel, weekTitle } from '../data';
import type { Result } from '../election';
import { seatsOf } from '../election';
import type { Broadcast } from '../types';
import { STATION_COLORS, inkOn } from '../colors';
import Search from './Search';

export default function Home({ b, results, all }: { b: Broadcast; results: Result[]; all: Result[] }) {
  const seats = seatsOf(b.models);
  const flips = results.filter((r) => r.kind === 'flip').length;
  const holds = results.filter((r) => r.kind === 'hold').length;
  const sweeps = results.filter((r) => r.unanimous).length;
  const close = [...results].filter((r) => r.standings.length > 1).sort((a, c) => a.margin - c.margin).slice(0, 3);

  return (
    <div className="home">
      <section className="hero">
        <p className="kicker">{weekTitle(b.week)} · 일요일 밤 AI 6곳 동시 개표</p>
        <h1>
          AI한테 “뭐가 제일 좋아?” 물었더니,
          <br />
          <span>투표소마다 당선자가 달랐다</span>
        </h1>
        <Search results={all} />
        <div className="scoreboard">
          <Stat n={results.length} label="선거구" />
          <Stat n={holds} label="현역 재선" />
          <Stat n={flips} label="당선자 교체" hot />
          <Stat n={sweeps} label="6곳 싹쓸이" />
        </div>
      </section>

      <section className="panel">
        <h2>선거인단 100석</h2>
        <p className="sub">투표소(AI)마다 GenRank.com이 매긴 가중치만큼 의석이 있습니다. 투표소는 자기 답의 1위에게 의석을 몰아줍니다.</p>
        <div className="seatbar">
          {b.models.map((m, i) => {
            const bg = STATION_COLORS[i % STATION_COLORS.length];
            return (
            <div key={m.id} style={{ flex: seats[m.id], background: bg, color: inkOn(bg) }}>
              <b>{seats[m.id]}</b>
              <span>{modelLabel(m.id, m.name)}</span>
            </div>
            );
          })}
        </div>
      </section>

      <section className="panel">
        <h2>오늘의 초접전 선거구</h2>
        <div className="close-grid">
          {close.map((r) => (
            <a key={r.district.slug} href={`#/d/${r.district.slug}`} className="close-card">
              <p className="q">「{r.district.text}」</p>
              <p className="vs">
                <b>{r.standings[0].name}</b> <i>vs</i> {r.standings[1].name}
              </p>
              <p className="gap">{r.margin === 0 ? '의석 동률 · 득표로 갈림' : `${r.margin.toFixed(0)}석 차`}</p>
            </a>
          ))}
        </div>
      </section>

      <section className="panel">
        <a href="#/ai" className="local-teaser ai-teaser">
          <span className="kicker">투표소 성향 분석</span>
          <b>어느 AI 말을 믿을까? 적중률·나 홀로 1위·출처 습관 비교 ›</b>
        </a>
        <a href="#/reform" className="local-teaser reform-teaser">
          <span className="kicker">선거제도 개혁 시뮬레이터</span>
          <b>가중치를 없애고 1 AI 1표로 하면? 투표지는 그대로, 규칙만 바꿔 다시 개표 ›</b>
        </a>
        {b.locals?.map((l) => (
          <a key={l.key} href={`#/local/${l.key}`} className="local-teaser">
            <span className="kicker">지방선거 동시 개표</span>
            <b>{l.nickname}: “OO 카페 추천해 줘” {l.districts.length}개 지역 지도 ›</b>
          </a>
        ))}
        <h2>선거구 개표 현황</h2>
        <div className="legend">
          <span className="lg hold">현역 재선</span>
          <span className="lg flip">당선자 교체</span>
          <span className="lg new">첫 개표</span>
          <span className="lg sweep">6곳 싹쓸이</span>
        </div>
        {b.provinces.map((p) => (
          <div key={p.key} className="province">
            <a href={`#/p/${p.key}`} className="province-head" style={{ borderColor: p.color }}>
              <b>{p.nickname}</b>
              <span>{p.name}</span>
              <em>광역 1위 {p.ranking[0]?.name} ›</em>
            </a>
            <div className="tiles">
              {p.districts.map((slug) => {
                const r = results.find((x) => x.district.slug === slug);
                if (!r) return null;
                return (
                  <a key={slug} href={`#/d/${slug}`} className={`tile ${r.kind} ${r.unanimous ? 'sweep' : ''}`}>
                    <span className="sr-only">{r.kind === 'flip' ? '당선자 교체. ' : r.kind === 'hold' ? '현역 재선. ' : '첫 개표. '}{r.unanimous ? '6곳 싹쓸이. ' : ''}</span>
                    <span className="tile-q">{r.district.text}</span>
                    <b className="tile-w">{r.winner?.name ?? '무효'}</b>
                    {r.kind === 'flip' && r.incumbent && <span className="tile-x">현역 {r.incumbent.name} 낙선</span>}
                    {r.streak >= 3 && <span className="tile-x">{r.streak}선 연임</span>}
                  </a>
                );
              })}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}

function Stat({ n, label, hot }: { n: number; label: string; hot?: boolean }) {
  return (
    <div className={`stat ${hot ? 'hot' : ''}`}>
      <b>{n}</b>
      <span>{label}</span>
    </div>
  );
}
