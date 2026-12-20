import { useMemo, useState } from 'react';
import { modelLabel } from '../data';
import { firstPlace } from '../election';
import { RULES, runRule, type RuleKey } from '../reform';
import { STATION_COLORS } from '../colors';
import type { Broadcast } from '../types';

type Scope = 'national' | 'local';

export default function ReformView({ b }: { b: Broadcast }) {
  const [rule, setRule] = useState<RuleKey>('equal');
  const [scope, setScope] = useState<Scope>('national');
  const districts = useMemo(() => b.districts.filter((d) => (scope === 'local' ? d.region : !d.region)), [b, scope]);

  const rows = useMemo(
    () =>
      districts.map((d) => {
        const now = runRule(d, b.models, 'current')[0];
        const next = runRule(d, b.models, rule)[0];
        return { d, now, next, changed: (now?.id ?? '') !== (next?.id ?? '') };
      }),
    [districts, b.models, rule],
  );
  const changed = rows.filter((r) => r.changed);

  // AI별 영향력: 그 AI의 1위가 당선자와 같은 선거구 비율
  const power = (pick: 'now' | 'next') =>
    b.models.map((m, i) => {
      let hit = 0;
      let n = 0;
      for (const r of rows) {
        const st = r.d.stations.find((s) => s.model === m.id && s.status === 'ok' && s.ballot.length);
        if (!st) continue;
        n++;
        const w = r[pick]?.id;
        if (w && firstPlace(st.ballot).includes(w)) hit++;
      }
      return { m, color: STATION_COLORS[i % STATION_COLORS.length], pct: n ? (hit / n) * 100 : 0 };
    });
  const before = power('now');
  const after = power('next');
  const info = RULES.find((r) => r.key === rule)!;

  return (
    <div className="reform">
      <a href="#/" className="back">‹ 총선 개표 현황</a>
      <p className="kicker">선거제도 개혁 시뮬레이터 · 이 방송의 가상 규칙</p>
      <h1>
        투표지는 그대로, <span>규칙만 바꾸면</span>
        <br />
        당선자도 바뀔까?
      </h1>
      <p className="sub">
        GenRank.com이 받은 AI 6곳의 답(투표지)은 한 글자도 바꾸지 않고, 개표 규칙만 바꿔 다시 셉니다. 어떤 규칙도 GenRank.com 공식 순위가 아닙니다.
      </p>

      <div className="seg">
        <button className={scope === 'national' ? 'on' : ''} onClick={() => setScope('national')}>
          총선 {b.districts.filter((d) => !d.region).length}곳
        </button>
        {b.locals?.length ? (
          <button className={scope === 'local' ? 'on' : ''} onClick={() => setScope('local')}>
            지방선거 {b.districts.filter((d) => d.region).length}곳
          </button>
        ) : null}
      </div>

      <div className="rules">
        {RULES.filter((r) => r.key !== 'current').map((r) => (
          <button key={r.key} className={`rule-card ${rule === r.key ? 'on' : ''}`} onClick={() => setRule(r.key)}>
            <b>{r.name}</b>
            <span>{r.desc}</span>
          </button>
        ))}
      </div>

      <section className="panel verdict">
        <p className="kicker">현행 → {info.name}</p>
        <p className="big">
          <b>{changed.length}</b>곳 당선자 교체 <span className="dim">/ {rows.length}곳</span>
        </p>
        <h3>AI별 영향력: 그 AI가 1위로 꼽은 후보가 당선된 선거구 비율</h3>
        <ul className="power">
          {before.map((x, i) => (
            <li key={x.m.id}>
              <span className="pw-name">
                <i style={{ background: x.color }} />
                {modelLabel(x.m.id)}
              </span>
              <span className="pw-bars">
                <span className="pw-row">
                  <em>현행</em>
                  <span className="bar">
                    <i style={{ width: `${x.pct}%`, background: '#4a5578' }} />
                  </span>
                  <b>{x.pct.toFixed(0)}%</b>
                </span>
                <span className="pw-row">
                  <em>{info.short}</em>
                  <span className="bar">
                    <i style={{ width: `${after[i].pct}%`, background: x.color }} />
                  </span>
                  <b>{after[i].pct.toFixed(0)}%</b>
                </span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="panel">
        <h2>당선자가 바뀌는 선거구</h2>
        {!changed.length && <p className="dim">이 규칙으로는 바뀌는 곳이 없습니다.</p>}
        <ul className="changes">
          {changed.map(({ d, now, next }) => (
            <li key={d.slug}>
              <a href={`#/d/${d.slug}`}>
                <span className="ch-q">「{d.text}」</span>
                <span className="ch-w">
                  <s>{now?.name ?? '무효'}</s> → <b>{next?.name ?? '무효'}</b>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>
      <p className="rule">선거구를 누르면 현행 규칙의 개표 화면으로 갑니다. 출처: GenRank.com</p>
    </div>
  );
}
