import { modelLabel, weekTitle } from '../data';
import type { Result } from '../election';
import { firstPlace, seatsOf } from '../election';
import type { Broadcast } from '../types';
import { STATION_COLORS, inkOn } from '../colors';
import { useState } from 'react';
import Search from './Search';
import Scope from './Scope';

type Filter = 'all' | 'hold' | 'flip' | 'sweep';
const FILTER_LABEL: Record<Filter, string> = { all: '전체', hold: '현역 재선', flip: '당선자 교체', sweep: '6곳 싹쓸이' };
const PREVIEW = 6; // 광역마다 먼저 보여 줄 선거구 수
const pass = (r: Result, f: Filter) => f === 'all' || (f === 'sweep' ? r.unanimous : r.kind === f);

export default function Home({ b, results, all }: { b: Broadcast; results: Result[]; all: Result[] }) {
  const seats = seatsOf(b.models);
  const flips = results.filter((r) => r.kind === 'flip').length;
  const holds = results.filter((r) => r.kind === 'hold').length;
  const sweeps = results.filter((r) => r.unanimous).length;
  // AI 6곳의 1위가 얼마나 갈렸나 (README의 문제 제기 숫자를 화면에서도 같은 계산으로)
  const firstsPer = results.map((r) => new Set(r.district.stations.filter((s) => s.status === 'ok' && s.ballot.length).flatMap((s) => firstPlace(s.ballot))).size);
  const avgFirsts = firstsPer.reduce((a, c) => a + c, 0) / Math.max(1, firstsPer.length);
  const split3 = firstsPer.filter((n) => n >= 3).length;
  const [filter, setFilter] = useState<Filter>('all');
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const expand = (key: string) => setExpanded((s) => new Set(s).add(key));
  const pick = (f: Filter) => {
    setFilter((cur) => (cur === f ? 'all' : f));
    document.getElementById('board')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const shown = results.filter((r) => pass(r, filter)).length;
  const close = [...results].filter((r) => r.standings.length > 1).sort((a, c) => a.margin - c.margin).slice(0, 3);

  return (
    <div className="home">
      <section className="hero">
        <p className="kicker">
          {weekTitle(b.week)} · 일요일 밤 AI 6곳 동시 개표 ·{' '}
          <a href="https://www.genrank.com" target="_blank" rel="noreferrer noopener">
            출처: GenRank.com
          </a>
        </p>
        <h1>
          AI한테 “뭐가 제일 좋아?” 물었더니,
          <br />
          <span>투표소마다 당선자가 달랐다</span>
        </h1>
        <p className="hero-fact">
          질문 {results.length}개에 AI 6곳이 꼽은 1위는 질문당 평균 <b>{avgFirsts.toFixed(1)}명</b>. 1위가 3명 이상으로 갈린 질문 <b>{split3}개</b>, 6곳이 한 후보로
          모인 질문은 <b>{sweeps}개</b>뿐입니다.
        </p>
        <Scope b={b} />
        <Search results={all} />
        {/* 점수판 = 개표 현황 필터. 숫자를 누르면 그 선거구만 본다 */}
        <div className="scoreboard" role="group" aria-label="개표 현황 골라 보기">
          <Stat n={results.length} label="선거구 전체" on={filter === 'all'} onClick={() => pick('all')} />
          <Stat n={holds} label="현역 재선" on={filter === 'hold'} onClick={() => pick('hold')} />
          <Stat n={flips} label="당선자 교체" hot on={filter === 'flip'} onClick={() => pick('flip')} />
          <Stat n={sweeps} label="6곳 싹쓸이" on={filter === 'sweep'} onClick={() => pick('sweep')} />
        </div>
      </section>

      <section className="panel">
        <h2>선거인단 100석</h2>
        <p className="sub">투표소(AI)마다 GenRank.com이 매긴 가중치만큼 의석이 있습니다. 투표소는 자기 답의 1위에게 의석을 몰아줍니다.</p>
        <div className="seatbar" aria-hidden="true">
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
        {/* 좁은 화면에서는 막대 안 이름 대신 범례로 (막대 비율은 그대로 유지) */}
        <ul className="seat-legend">
          {b.models.map((m, i) => (
            <li key={m.id}>
              <i style={{ background: STATION_COLORS[i % STATION_COLORS.length] }} />
              {modelLabel(m.id, m.name)} <b>{seats[m.id]}석</b>
            </li>
          ))}
        </ul>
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

      <section className="features" aria-label="더 볼거리">
        <a href="#/ai" className="feature ai">
          <span className="f-kicker">투표소 성향 분석</span>
          <b>어느 AI 말을 믿을까?</b>
          <span className="f-desc">적중률 · 나 홀로 1위 · 출처 습관 비교</span>
          <span className="f-go">보기 ›</span>
        </a>
        <a href="#/reform" className="feature reform">
          <span className="f-kicker">선거제도 개혁 시뮬레이터</span>
          <b>1 AI 1표로 바꾸면?</b>
          <span className="f-desc">투표지는 그대로, 규칙만 바꿔 다시 개표</span>
          <span className="f-go">보기 ›</span>
        </a>
        <a href="#/b" className="feature brand">
          <span className="f-kicker">브랜드 성적표</span>
          <b>우리 브랜드는 어느 AI에서 1위?</b>
          <span className="f-desc">AI별 1위 · 언급 · 누락과 근거 출처</span>
          <span className="f-go">보기 ›</span>
        </a>
        {b.locals?.map((l) => (
          <a key={l.key} href={`#/local/${l.key}`} className="feature local">
            <span className="f-kicker">지방선거 동시 개표</span>
            <b>{l.nickname}</b>
            <span className="f-desc">“OO 카페 추천해 줘” {l.districts.length}개 지역 지도</span>
            <span className="f-go">보기 ›</span>
          </a>
        ))}
      </section>

      <section className="panel" id="board">
        <div className="board-head">
          <h2>선거구 개표 현황</h2>
          <div className="chips" role="group" aria-label="개표 현황 골라 보기">
            {(Object.keys(FILTER_LABEL) as Filter[]).map((f) => (
              <button key={f} className={`chip ${f}`} aria-pressed={filter === f} onClick={() => setFilter(f)}>
                {FILTER_LABEL[f]}
              </button>
            ))}
          </div>
        </div>
        <p className="board-count" aria-live="polite">
          {filter === 'all' ? `선거구 ${shown}곳` : `${FILTER_LABEL[filter]} ${shown}곳만 보는 중`}
        </p>
        <div className="legend">
          <span className="lg hold">현역 재선</span>
          <span className="lg flip">당선자 교체</span>
          <span className="lg new">첫 개표</span>
          <span className="lg sweep">6곳 싹쓸이</span>
        </div>
        {b.provinces.map((p) => {
          const rs = p.districts.map((slug) => results.find((x) => x.district.slug === slug)).filter((r): r is Result => !!r && pass(r, filter));
          if (!rs.length) return null;
          const folded = filter === 'all' && !expanded.has(p.key) && rs.length > PREVIEW;
          const visible = folded ? rs.slice(0, PREVIEW) : rs;
          return (
          <div key={p.key} className="province">
            <a href={`#/p/${p.key}`} className="province-head" style={{ borderColor: p.color }}>
              <b>{p.nickname}</b>
              <span>{p.name}</span>
              <em>광역 1위 {p.ranking[0]?.name} ›</em>
            </a>
            <div className="tiles">
              {visible.map((r) => {
                const slug = r.district.slug;
                return (
                  <a key={slug} href={`#/d/${slug}`} className={`tile ${r.kind} ${r.unanimous ? 'sweep' : ''}`}>
                    <span className="sr-only">{r.kind === 'flip' ? '당선자 교체. ' : r.kind === 'hold' ? '현역 재선. ' : '첫 개표. '}{r.unanimous ? '6곳 싹쓸이. ' : ''}</span>
                    <span className="tile-q">{r.district.text}</span>
                    <b className="tile-w">{r.winner?.name ?? '무효'}</b>
                    {r.kind === 'flip' && r.incumbent && <span className="tile-x">지난주 {r.incumbent.name}</span>}
                    {r.streak >= 3 && <span className="tile-x">{r.streak}선 연임</span>}
                  </a>
                );
              })}
            </div>
            {folded && (
              <button className="more" onClick={() => expand(p.key)} aria-label={`${p.nickname} 선거구 ${rs.length - PREVIEW}곳 더 보기`}>
                {rs.length - PREVIEW}곳 더 보기 ▾
              </button>
            )}
          </div>
          );
        })}
      </section>
    </div>
  );
}

function Stat({ n, label, hot, on, onClick }: { n: number; label: string; hot?: boolean; on: boolean; onClick: () => void }) {
  return (
    <button className={`stat ${hot ? 'hot' : ''}`} aria-pressed={on} onClick={onClick}>
      <b>{n}</b>
      <span>
        {label} <em aria-hidden="true">›</em>
      </span>
    </button>
  );
}
