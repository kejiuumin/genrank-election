import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useDialog } from '../useDialog';
import { safeUrl } from '../safe';
import { loadDetail, modelLabel, placeOf, stationLabel, timeKST } from '../data';
import { byName, callRace, firstPlace, seatsOf, tally, type Result } from '../election';
import type { Broadcast, Citation, Station } from '../types';
import { STATION_COLORS } from '../colors';
import { josa } from '../josa';
const Answer = lazy(() => import('./Answer').then((m) => ({ default: m.Answer })));
import { evidenceOf, type Evidence } from '../trust';
import { runRule } from '../reform';
import { canShareImage, drawCard, saveCard, shareCard } from '../card';

const STEP_MS = 1900;

export default function DistrictView({ b, result }: { b: Broadcast; result: Result }) {
  const d = result.district;
  const seats = useMemo(() => seatsOf(b.models), [b.models]);
  const colorOf = (model: string) => STATION_COLORS[Math.max(0, b.models.findIndex((m) => m.id === model)) % STATION_COLORS.length];
  const place = placeOf(b, d);

  const [counted, setCounted] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [open, setOpen] = useState<Station | null>(null);
  const [preview, setPreview] = useState<{ url: string; cv: HTMLCanvasElement } | null>(null);
  const [toast, setToast] = useState('');
  const flash = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(''), 2200);
  };
  const closePreview = useCallback(() => setPreview(null), []);
  const closeDrawer = useCallback(() => setOpen(null), []);
  const makeCard = async () => {
    const cv = await drawCard(b, result, seats);
    setPreview({ url: cv.toDataURL('image/png'), cv });
  };
  const copyLink = async () => {
    await navigator.clipboard.writeText(location.href);
    flash('선거구 링크를 복사했어요');
  };
  const total = d.stations.length;
  const done = counted >= total;

  useEffect(() => {
    if (!playing || done) return;
    const t = setTimeout(() => setCounted((c) => c + 1), counted === 0 ? 600 : STEP_MS);
    return () => clearTimeout(t);
  }, [playing, counted, done]);

  const standings = tally(d.stations, seats, d.names, counted);
  const countedSeats = d.stations.slice(0, counted).reduce((s, st) => s + (seats[st.model] ?? 0), 0);
  const allSeats = d.stations.reduce((s, st) => s + (seats[st.model] ?? 0), 0);
  const call = callRace(standings, allSeats - countedSeats, done);
  const leader = standings[0];
  const exitPoll = result.incumbent;
  // 개표 전: 결과를 미리 알려 주지 않도록 출마 후보를 가나다순 0석으로 소개
  const roster = useMemo(
    () => tally(d.stations, seats, d.names).map((s) => ({ ...s, seats: 0, mentions: 0 })).sort((a, c) => byName(a.name, c.name)).slice(0, 6),
    [d, seats],
  );
  const top = counted === 0 ? roster : standings.slice(0, 6);
  // 화면 낭독기용 개표 중계
  const lastSt = counted > 0 ? d.stations[counted - 1] : null;
  const announce = !lastSt
    ? ''
    : done && leader
      ? `개표 완료. ${leader.name} 당선 확정, ${leader.seats}석.`
      : `${stationLabel(lastSt.model)} 개표. ${lastSt.status === 'ok' && lastSt.ballot.length ? `1위 ${firstPlace(lastSt.ballot).map((id) => d.names[id] ?? id).join(', ')}` : '무효'}. 선두 ${leader?.name ?? ''} ${leader?.seats ?? 0}석.`;
  const maxSeats = Math.max(50, ...top.map((s) => s.seats));

  return (
    <div className="district">
      <a href={place.back} className="back">{place.backLabel}</a>
      <p className="kicker">
        {place.kicker}
      </p>
      <h1 className="district-title">「{d.text}」</h1>
      <p className="sub">
        GenRank.com이 {d.week} 주에 AI 6곳에 똑같이 물은 질문입니다. 투표소는 실제로 답이 들어온 순서대로 엽니다.
      </p>

      {exitPoll && (
        <div className="exitpoll">
          <span className="ep-tag">출구조사</span>
          <span>
            지난주({d.previous?.week}) 결과로 본 예상 당선자 <b>{exitPoll.name}</b>
          </span>
          {done && (
            <span className={`ep-verdict ${exitPoll.id === leader?.id ? 'hit' : 'miss'}`}>
              {exitPoll.id === leader?.id ? '적중' : '빗나감'}
            </span>
          )}
        </div>
      )}

      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
      <div className="controls">
        {counted === 0 && !playing ? (
          <button className="btn primary" onClick={() => setPlaying(true)}>
            ▶ 개표 시작
          </button>
        ) : done ? (
          <button
            className="btn"
            onClick={() => {
              setCounted(0);
              setPlaying(true);
            }}
          >
            ↺ 다시 개표
          </button>
        ) : (
          <button className="btn" onClick={() => setPlaying((p) => !p)}>
            {playing ? '❚❚ 잠시 멈춤' : '▶ 계속'}
          </button>
        )}
        {done && (
          <>
            <button className="btn share" onClick={makeCard}>
              결과 카드 만들기
            </button>
            <button className="btn ghost" onClick={copyLink}>
              링크 복사
            </button>
          </>
        )}
        {!done && (
          <button className="btn ghost" onClick={() => setCounted(total)}>
            결과 바로 보기
          </button>
        )}
        <div className="progress">
          <span>개표율</span>
          <div className="progress-bar">
            <i style={{ width: `${(countedSeats / allSeats) * 100}%` }} />
          </div>
          <b>{Math.round((countedSeats / allSeats) * 100)}%</b>
        </div>
      </div>

      <div className="count-grid">
        <section className="board">
          {call !== 'counting' && leader && (
            <div className={`call ${call}`}>
              <em>{call === 'confirmed' ? '당선 확정' : '당선 확실'}</em>
              <b>{leader.name}</b>
              {call === 'confirmed' && result.incumbent && (
                <span>
                  {result.kind === 'hold'
                    ? result.streak >= 3
                      ? `${result.streak}주 연속 당선 · ${result.streak}선`
                      : '현역 재선 성공'
                    : `지난주 ${result.incumbent.name}에서 교체`}
                  {result.unanimous ? ' · 투표소 6곳 싹쓸이' : ''}
                </span>
              )}
            </div>
          )}
          {lastSt && !done && (
            <p className="caption" key={counted} aria-hidden="true">
              <span style={{ background: colorOf(lastSt.model) }} />
              <em>방금 개표</em> {stationLabel(lastSt.model)} ·{' '}
              <b>{lastSt.status === 'ok' && lastSt.ballot.length ? `1위 ${firstPlace(lastSt.ballot).map((id) => d.names[id] ?? id).join(' · ')}` : '무효'}</b>
            </p>
          )}
          {counted === 0 && (
            <p className="waiting">
              <b>출마 후보 {roster.length}명</b> · 투표함 {total}개 도착 대기 중
            </p>
          )}
          <ol className="bars">
            {top.map((s, i) => (
              <li key={s.id} className={i === 0 && counted > 0 ? 'lead' : ''}>
                <span className="cand">{s.name}</span>
                <div className="bar">
                  <i style={{ width: `${(s.seats / maxSeats) * 100}%` }} />
                </div>
                <span className="seats">
                  <b>{s.seats % 1 ? s.seats.toFixed(1) : s.seats}</b>석
                </span>
                <span className="mentions">{counted === 0 ? '' : `${s.mentions}곳 언급`}</span>
              </li>
            ))}
          </ol>
          {done && result.past.length > 0 && (
            <div className="reign">
              <h3>역대 당선자 (이 방송 규칙)</h3>
              <ol>
                <li className="now">
                  <span>{d.week.slice(5).replace('-', '/')}</span>
                  <b>{result.winner?.name ?? '무효'}</b>
                </li>
                {result.past.map((p) => (
                  <li key={p.week} className={p.winner === result.winner?.id ? 'same' : ''}>
                    <span>{p.week.slice(5).replace('-', '/')}</span>
                    <b>{p.name}</b>
                  </li>
                ))}
              </ol>
            </div>
          )}
          {d.merged && (
            <p className="merged">
              같은 후보로 합쳐 셌습니다: {d.merged.map((m) => `${m.name} ← ${m.aliases.join(', ')}`).join(' · ')}
            </p>
          )}
          <p className="rule">
            개표 규칙(이 방송 기준): 투표소는 자기 답의 1위에게 의석을 모두 줍니다. 공동 1위면 나눠 줍니다. 의석이 같으면 언급한 투표소가 많은 후보가 앞섭니다.
          </p>
        </section>

        <section className="stations">
          {d.stations.map((st, i) => {
            const opened = i < counted;
            const firsts = firstPlace(st.ballot).map((id) => d.names[id] ?? id);
            return (
              <button
                key={st.model}
                className={`station ${opened ? 'opened' : ''} ${i === counted - 1 ? 'just' : ''}`}
                style={{ borderLeftColor: colorOf(st.model) }}
                onClick={() => opened && setOpen(st)}
                disabled={!opened}
              >
                <span className="st-time">{timeKST(st.measuredAt)}</span>
                <span className="st-name">{stationLabel(st.model)}</span>
                <span className="st-seats">{seats[st.model]}석</span>
                <span className="st-result" title={opened ? '답변 원문 보기' : undefined}>
                  {!opened ? '개표 대기' : st.status !== 'ok' || !st.ballot.length ? '무효 (답 없음)' : `1위 ${firsts.join(' · ')}`}
                </span>
                {opened && (
                  <span className="st-more" aria-hidden="true">
                    원문 ›
                  </span>
                )}
              </button>
            );
          })}
        </section>
      </div>

      {done && <TrustPanel b={b} result={result} />}

      {preview && (
        <CardModal
          url={preview.url}
          alt={`「${d.text}」 개표 결과 카드`}
          onSave={async () => {
            await saveCard(preview.cv, d.text);
            flash('이미지를 저장했어요');
          }}
          onShare={canShareImage() ? () => shareCard(preview.cv, d.text, location.href) : undefined}
          onClose={closePreview}
        />
      )}
      {toast && <div className="toast">{toast}</div>}
      {open && <StationDrawer st={open} week={d.week} slug={d.slug} names={d.names} onClose={closeDrawer} />}
    </div>
  );
}

function StationDrawer({ st, week, slug, names, onClose }: { st: Station; week: string; slug: string; names: Record<string, string>; onClose: () => void }) {
  const [detail, setDetail] = useState<{ text: string; citations: Citation[] } | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    loadDetail(week, slug).then(
      (x) => alive && setDetail(x.stations[st.model] ?? { text: '', citations: [] }),
      () => alive && setFailed(true),
    );
    return () => {
      alive = false;
    };
  }, [week, slug, st.model]);
  const ref = useDialog<HTMLElement>(onClose);
  return (
    <div className="drawer-bg" onClick={onClose}>
      <aside ref={ref} className="drawer" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={`${modelLabel(st.model)} 답변`}>
        <button className="drawer-x" onClick={onClose} aria-label="닫기">
          ×
        </button>
        <p className="kicker">{timeKST(st.measuredAt)} 개표</p>
        <h2>{stationLabel(st.model)}의 투표지</h2>
        <ol className="ballot">
          {st.ballot.map((c) => (
            <li key={c.id}>
              <b>{c.rank}위</b> {names[c.id] ?? c.name}
            </li>
          ))}
        </ol>
        <h3>근거로 든 출처 {st.cites}곳</h3>
        {failed && <p className="dim">답변 원문을 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.</p>}
        {!detail && !failed && <p className="dim">투표함 여는 중…</p>}
        {detail && (
        <>
        <ul className="cites">
          {detail.citations.map((c) => (
            <li key={c.url}>
              {safeUrl(c.url) ? (
                <a href={safeUrl(c.url)} target="_blank" rel="noreferrer noopener nofollow">
                  {c.title || c.domain}
                </a>
              ) : (
                <span>{c.title || c.domain}</span>
              )}
              <span>{c.domain}</span>
            </li>
          ))}
          {!detail.citations.length && <li className="dim">출처 없이 답함</li>}
        </ul>
        <h3>답변 원문</h3>
        <p className="legend-inline">
          <mark className="m1">1위로 뽑은 후보</mark> <mark className="mx">투표지에 오른 후보</mark>
        </p>
        <Suspense fallback={<p className="dim">답변 정리 중…</p>}>
          <Answer text={detail.text} ballot={st.ballot} names={names} />
        </Suspense>
        </>
        )}
        <p className="dim">출처: GenRank.com</p>
      </aside>
    </div>
  );
}

function CardModal({ url, alt, onSave, onShare, onClose }: { url: string; alt: string; onSave: () => void; onShare?: () => void; onClose: () => void }) {
  const ref = useDialog<HTMLDivElement>(onClose);
  return (
    <div className="drawer-bg card-bg" onClick={onClose}>
      <div ref={ref} className="card-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="결과 카드">
        <img src={url} alt={alt} />
        <div className="controls">
          <button className="btn primary" onClick={onSave}>
            이미지 저장
          </button>
          {onShare && (
            <button className="btn" onClick={onShare}>
              공유하기
            </button>
          )}
          <button className="btn ghost" onClick={onClose}>
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}

/** 이 결과, 얼마나 믿을까: 합의 · 순위 전체 · 근거 · 최신성을 한 점수로 합치지 않고 따로 */
function TrustPanel({ b, result }: { b: Broadcast; result: Result }) {
  const d = result.district;
  const w = result.winner;
  const [ev, setEv] = useState<Evidence | 'loading' | 'error'>('loading');
  useEffect(() => {
    let alive = true;
    loadDetail(d.week, d.slug).then(
      (x) => alive && setEv(evidenceOf(result, x)),
      () => alive && setEv('error'),
    );
    return () => {
      alive = false;
    };
  }, [d.week, d.slug, result]);
  if (!w) return null;
  const valid = d.stations.filter((s) => s.status === 'ok' && s.ballot.length);
  const backers = valid.filter((s) => firstPlace(s.ballot).includes(w.id));
  const points = runRule(d, b.models, 'points')[0];
  const sameByPoints = points?.id === w.id;
  const times = valid.map((s) => s.measuredAt).filter(Boolean).sort();
  const total = typeof ev === 'object' ? ev.groups.reduce((s, g) => s + g.n, 0) : 0;

  return (
    <section className="panel trust" aria-labelledby="trust-h">
      <h2 id="trust-h">이 결과, 얼마나 믿을까?</h2>
      <p className="sub">
        AI 여럿이 같은 답을 냈다고 그 답이 정답인 것은 아닙니다. 그래서 아래 네 가지를 <b>하나의 점수로 합치지 않고</b> 따로 보여 드립니다.
      </p>
      <dl className="trust-grid">
        <div>
          <dt>AI 합의</dt>
          <dd>
            <b>
              {valid.length}곳 중 {backers.length}곳
            </b>
            <small>
              AI가 {w.name}
              {josa(w.name, '을', '를')} 1위로 꼽았습니다. 답에 이름을 올린 AI는 {w.mentions}곳입니다.
            </small>
          </dd>
        </div>
        <div>
          <dt>순위 전체로 세면</dt>
          <dd>
            <b className={sameByPoints ? '' : 'diff'}>{sameByPoints ? '같은 1위' : `${points?.name ?? '–'}`}</b>
            <small>
              {sameByPoints
                ? '2위·3위까지 점수로 더해도(순위 점수제) 1위가 같습니다.'
                : `1위만 세면 ${w.name}, 2위·3위까지 점수로 더하면(순위 점수제) ${points?.name}이(가) 앞섭니다. 1위만 세는 규칙이 결과를 바꾼 선거구입니다.`}{' '}
              <a href="#/reform">규칙 비교 ›</a>
            </small>
          </dd>
        </div>
        <div>
          <dt>근거가 서로 다른가</dt>
          <dd>
            {ev === 'loading' && <small>답변 원문의 출처를 모으는 중…</small>}
            {ev === 'error' && <small>답변 원문을 불러오지 못했습니다.</small>}
            {typeof ev === 'object' && (
              <>
                <b>
                  사이트 {ev.domains}곳{ev.backers.length >= 2 ? ` · 겹침 ${ev.shared.length}곳` : ''}
                </b>
                <small>
                  {ev.backers.length >= 2
                    ? ev.shared.length
                      ? `1위로 꼽은 AI ${ev.backers.length}곳 중 2곳 이상이 같은 사이트(${ev.shared
                          .slice(0, 3)
                          .map((s) => s.domain)
                          .join(', ')}${ev.shared.length > 3 ? ' 등' : ''})를 참고했습니다. 같은 자료를 보고 낸 같은 답은 서로 독립적인 확인이 아닙니다.`
                      : `1위로 꼽은 AI ${ev.backers.length}곳이 서로 다른 사이트를 참고했습니다. 각자 다른 근거로 같은 답에 이르렀습니다.`
                    : 'AI 한 곳만 1위로 꼽아 근거를 서로 비교할 수 없습니다.'}
                  {ev.noCite.length > 0 && ` ${ev.noCite.map(stationLabel).join(' · ')}는 출처 없이 답했습니다.`}
                </small>
                {total > 0 && (
                  <span className="mix" role="img" aria-label={ev.groups.map((g) => `${g.label} ${g.n}곳`).join(', ')}>
                    {ev.groups.map((g) => (
                      <i key={g.label} style={{ flex: g.n, background: g.color }} title={`${g.label} ${g.n}곳`} />
                    ))}
                  </span>
                )}
                {total > 0 && (
                  <small className="mix-legend">
                    {ev.groups.map((g) => (
                      <span key={g.label}>
                        <i style={{ background: g.color }} />
                        {g.label} {g.n}
                      </span>
                    ))}
                  </small>
                )}
              </>
            )}
          </dd>
        </div>
        <div>
          <dt>얼마나 최근인가</dt>
          <dd>
            <b>답: {times.length ? kstDay(times[0]) : '–'} 측정</b>
            <small>
              AI의 답은 이번 주 GenRank.com이 받은 것입니다. 다만 AI가 인용한 글이 언제 쓰였는지는 GenRank.com 자료에 없어 판단하지 않습니다(주소에 날짜가 적힌 출처는
              1% 남짓입니다).
            </small>
          </dd>
        </div>
      </dl>
    </section>
  );
}

/** ISO 시각 → 한국 날짜 'M/D' */
const kstDay = (iso: string) => {
  const k = new Date(new Date(iso).getTime() + 9 * 3600_000);
  return `${k.getUTCMonth() + 1}/${k.getUTCDate()}`;
};
