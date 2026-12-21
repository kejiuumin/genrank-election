import { useEffect, useMemo, useState } from 'react';
import { loadDetail, stationLabel, weekTitle } from '../data';
import type { Result } from '../election';
import { brandIndex, findBrands, stationScores, type Brand } from '../brands';
import { groupOf } from '../sources';
import { STATION_COLORS } from '../colors';
import type { Broadcast } from '../types';

/** 브랜드 성적표: 우리 브랜드는 어느 AI에서 1위이고, 어디서 보이지 않나 */
export default function BrandView({ b, results, name }: { b: Broadcast; results: Result[]; name?: string }) {
  const index = useMemo(() => brandIndex(results), [results]);
  const brand = name ? findBrands(index, name, 1)[0] : undefined;
  if (!name) return <BrandHome b={b} index={index} />;
  if (!brand)
    return (
      <div className="state">
        <div>
          <p>이번 주 측정한 질문에 「{name}」이(가) 오른 답이 없습니다.</p>
          <p className="dim">
            출처: GenRank.com · {b.week} 주 측정
          </p>
          <a href="#/b" className="btn">
            다른 브랜드 찾기
          </a>
        </div>
      </div>
    );
  return <BrandReport b={b} brand={brand} />;
}

function BrandSearch({ index }: { index: Map<string, Brand> }) {
  const [q, setQ] = useState('');
  const hits = q.trim() ? findBrands(index, q, 8) : [];
  return (
    <div className="search">
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="브랜드 이름: BBQ, 스타벅스, 농심 신라면…"
        aria-label="브랜드 검색"
        onKeyDown={(e) => {
          if (e.key === 'Enter' && hits[0]) location.hash = `#/b/${encodeURIComponent(hits[0].name)}`;
        }}
      />
      {q.trim() && (
        <ul className="search-hits">
          {hits.map((x) => (
            <li key={x.key}>
              <a href={`#/b/${encodeURIComponent(x.name)}`}>
                <span>{x.name}</span>
                <b>질문 {x.seats.length}개</b>
              </a>
            </li>
          ))}
          {!hits.length && <li className="dim none">이번 주 답에 오른 브랜드 중에는 없습니다.</li>}
        </ul>
      )}
    </div>
  );
}

function BrandHome({ b, index }: { b: Broadcast; index: Map<string, Brand> }) {
  const top = [...index.values()]
    .map((x) => ({ x, wins: x.seats.filter((s) => s.place === 1).length }))
    .sort((a, c) => c.x.seats.length - a.x.seats.length || c.wins - a.wins)
    .slice(0, 24);
  return (
    <div className="brandview">
      <a href="#/" className="back">
        ‹ 총선 개표 현황
      </a>
      <p className="kicker">브랜드 성적표 · {weekTitle(b.week)}</p>
      <h1>
        우리 브랜드는
        <br />
        <span>어느 AI에서 1위일까?</span>
      </h1>
      <p className="sub">
        브랜드 하나가 이번 주 질문 전체에서 AI 6곳에게 몇 위를 받았는지, 어느 AI의 답에는 아예 없는지, 1위로 꼽힐 때 AI가 무엇을 근거로 들었는지 모아 봅니다.
      </p>
      <BrandSearch index={index} />
      <h2 className="bh-title">여러 질문에 이름이 오른 브랜드</h2>
      <ul className="brand-list">
        {top.map(({ x, wins }) => (
          <li key={x.key}>
            <a href={`#/b/${encodeURIComponent(x.name)}`}>
              <b>{x.name}</b>
              <span>
                질문 {x.seats.length}개{wins ? ` · 방송 1위 ${wins}곳` : ''}
              </span>
            </a>
          </li>
        ))}
      </ul>
      <p className="note dim">출처: GenRank.com · {b.week} 주 측정. AI가 추천한 순위일 뿐 맛·품질·판매 순위가 아닙니다.</p>
    </div>
  );
}

/** 받침에 맞는 조사 (영문·숫자로 끝나면 '을(를)') */
function josa(word: string, withFinal: string, without: string) {
  const c = word.trim().charCodeAt(word.trim().length - 1);
  if (c < 0xac00 || c > 0xd7a3) return `${withFinal}(${without})`;
  return (c - 0xac00) % 28 ? withFinal : without;
}

function rankCell(v: number | null | 'void' | undefined) {
  if (v === undefined || v === 'void') return <span className="rk void" title="이 AI는 답하지 않음">무효</span>;
  if (v === null) return <span className="rk none" title="답에 이름 없음">–</span>;
  return <span className={`rk ${v === 1 ? 'one' : v <= 3 ? 'top' : ''}`}>{v}위</span>;
}

function BrandReport({ b, brand }: { b: Broadcast; brand: Brand }) {
  const scores = stationScores(brand, b.models);
  const wins = brand.seats.filter((s) => s.place === 1).length;
  const firstsAll = scores.reduce((s, x) => s + x.firsts, 0);
  const validAll = scores.reduce((s, x) => s + x.valid, 0);
  const strong = [...scores].filter((s) => s.firsts > 0).sort((a, c) => c.firsts / c.valid - a.firsts / a.valid || c.firsts - a.firsts)[0];
  const worst = Math.max(0, ...scores.filter((s) => s.valid).map((s) => s.missing / s.valid));
  const blinds = worst > 0 ? scores.filter((s) => s.valid && s.missing / s.valid === worst) : [];
  const colorOf = (id: string) => STATION_COLORS[Math.max(0, b.models.findIndex((m) => m.id === id)) % STATION_COLORS.length];

  return (
    <div className="brandview">
      <a href="#/b" className="back">
        ‹ 브랜드 성적표
      </a>
      <p className="kicker">브랜드 성적표 · {weekTitle(b.week)} · 출처: GenRank.com</p>
      <h1>{brand.name}</h1>
      <p className="sub">이번 주 AI 6곳에게 물은 질문 {brand.seats.length}개의 답에 이름이 올랐습니다.</p>

      <div className="scoreboard static">
        <div className="stat">
          <b>{brand.seats.length}</b>
          <span>이름이 오른 질문</span>
        </div>
        <div className="stat">
          <b>{wins}</b>
          <span>방송 개표 1위</span>
        </div>
        <div className="stat">
          <b>
            {firstsAll}
            <small>/{validAll}</small>
          </b>
          <span>AI 답에서 1위</span>
        </div>
        <div className="stat">
          <b className="small">{strong ? stationLabel(strong.model.id) : '없음'}</b>
          <span>{strong ? '1위로 가장 자주 꼽은 투표소' : '1위로 꼽은 투표소'}</span>
        </div>
      </div>

      {(strong || blinds.length > 0) && (
        <div className="finding">
          {strong && (
            <p>
              <b>{stationLabel(strong.model.id)}</b>는 {strong.valid}개 질문 중 <b>{strong.firsts}개</b>에서 {brand.name}
              {josa(brand.name, '을', '를')} 1위로 꼽았습니다.
            </p>
          )}
          {blinds.length > 0 && (
            <p>
              <b>{blinds.map((s) => stationLabel(s.model.id)).join(' · ')}</b>의 답에는{' '}
              {worst === 1 ? (
                <>
                  <b>{blinds[0].valid}개 질문 모두</b> 이름이 없습니다.
                </>
              ) : (
                <>
                  {blinds[0].valid}개 질문 중 <b>{blinds[0].missing}개</b>에서 이름이 없습니다.
                </>
              )}{' '}
              {blinds.length > 1 ? '이 AI들이' : '이 AI가'} 근거로 삼는 출처에서 브랜드가 보이지 않는다는 신호일 수 있습니다.
            </p>
          )}
        </div>
      )}

      <section className="panel">
        <h2>투표소(AI)별 성적</h2>
        <p className="sub">각 AI가 답한 질문 가운데 1위로 꼽은 곳, 2위 이하로 언급한 곳, 이름이 없는 곳입니다.</p>
        <ul className="ai-score">
          {scores.map((s) => (
            <li key={s.model.id}>
              <span className="as-name">
                <i style={{ background: colorOf(s.model.id) }} />
                {stationLabel(s.model.id)}
              </span>
              <div className="as-bar" role="img" aria-label={`1위 ${s.firsts}곳, 언급 ${s.listed}곳, 없음 ${s.missing}곳`}>
                {s.firsts > 0 && <i className="one" style={{ flex: s.firsts }} />}
                {s.listed > 0 && <i className="listed" style={{ flex: s.listed }} />}
                {s.missing > 0 && <i className="miss" style={{ flex: s.missing }} />}
                {!s.valid && <i className="miss" style={{ flex: 1 }} />}
              </div>
              <span className="as-num">
                1위 <b>{s.firsts}</b> · 언급 {s.listed} · 없음 {s.missing}
                {s.avgRank != null && <em> · 평균 {s.avgRank.toFixed(1)}위</em>}
              </span>
            </li>
          ))}
        </ul>
        <p className="legend">
          <span className="lg one">1위</span>
          <span className="lg listed">2위 이하 언급</span>
          <span className="lg miss">답에 없음</span>
        </p>
      </section>

      <section className="panel">
        <h2>질문별 순위</h2>
        <div className="rank-table-wrap" tabIndex={0} role="region" aria-label="질문별 AI 순위 표">
          <table className="rank-table">
            <thead>
              <tr>
                <th scope="col">질문</th>
                <th scope="col">방송 개표</th>
                {b.models.map((m) => (
                  <th scope="col" key={m.id}>
                    {stationLabel(m.id).replace(' 투표소', '')}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {brand.seats
                .slice()
                .sort((a, c) => a.place - c.place)
                .map((s) => (
                  <tr key={s.r.district.slug}>
                    <th scope="row">
                      <a href={`#/d/${s.r.district.slug}`}>
                        「{s.r.district.text}」{s.r.district.region ? ` · ${s.r.district.region.name}` : ''}
                      </a>
                    </th>
                    <td>{s.place === 1 ? <b className="win">1위</b> : `${s.place}위`}</td>
                    {b.models.map((m) => (
                      <td key={m.id}>{rankCell(s.ranks[m.id])}</td>
                    ))}
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>

      <Sources b={b} brand={brand} />
      <p className="note dim">
        방송 개표 순위는 이 방송의 규칙(AI별 1위에게 의석을 몰아주기)으로 계산한 것이고 GenRank.com 공식 점수가 아닙니다. AI가 추천한 순위일 뿐 맛·품질·판매
        순위가 아닙니다. 출처: GenRank.com · {b.week} 주 측정
      </p>
    </div>
  );
}

/** 이 브랜드를 3위 안에 꼽은 답들이 인용한 출처 */
function Sources({ b, brand }: { b: Broadcast; brand: Brand }) {
  const [state, setState] = useState<{ domains: { domain: string; n: number; group: string; color: string }[]; answers: number } | 'loading' | 'error'>('loading');
  useEffect(() => {
    let alive = true;
    const seats = brand.seats.slice(0, 20);
    Promise.allSettled(seats.map((s) => loadDetail(b.week, s.r.district.slug))).then((res) => {
      if (!alive) return;
      const count = new Map<string, { n: number; type: string | null }>();
      let answers = 0;
      res.forEach((x, i) => {
        if (x.status !== 'fulfilled') return;
        for (const [model, rank] of Object.entries(seats[i].ranks)) {
          if (typeof rank !== 'number' || rank > 3) continue;
          answers++;
          for (const c of x.value.stations[model]?.citations ?? []) {
            const cur = count.get(c.domain) ?? { n: 0, type: c.type };
            cur.n++;
            count.set(c.domain, cur);
          }
        }
      });
      if (!answers && res.every((x) => x.status === 'rejected')) return setState('error');
      const domains = [...count.entries()]
        .sort((a, c) => c[1].n - a[1].n)
        .slice(0, 8)
        .map(([domain, v]) => ({ domain, n: v.n, group: groupOf(v.type).label, color: groupOf(v.type).color }));
      setState({ domains, answers });
    });
    return () => {
      alive = false;
    };
  }, [b.week, brand]);

  return (
    <section className="panel">
      <h2>AI가 이 브랜드를 꼽을 때 든 근거</h2>
      {state === 'loading' && <p className="dim">답변 원문의 출처를 모으는 중…</p>}
      {state === 'error' && <p className="dim">답변 원문을 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.</p>}
      {typeof state === 'object' && (
        <>
          <p className="sub">이 브랜드를 3위 안에 꼽은 AI 답 {state.answers}개가 참고한 사이트입니다{brand.seats.length > 20 ? ' (이름이 오른 질문 중 앞 20개 기준)' : ''}. AI가 이 브랜드를 추천할 때 어디를 보고 있는지 알 수 있습니다.</p>
          {state.domains.length ? (
            <ol className="domains big">
              {state.domains.map((x) => (
                <li key={x.domain}>
                  <span>
                    <i style={{ background: x.color }} />
                    {x.domain}
                    <em>{x.group}</em>
                  </span>
                  <b>{x.n}회</b>
                </li>
              ))}
            </ol>
          ) : (
            <p className="dim">인용한 출처가 없습니다.</p>
          )}
        </>
      )}
    </section>
  );
}
