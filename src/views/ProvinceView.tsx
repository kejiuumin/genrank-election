import type { Result } from '../election';
import type { Broadcast, Province } from '../types';

export default function ProvinceView({ b, province: p, results }: { b: Broadcast; province: Province; results: Result[] }) {
  const mine = results.filter((r) => r.district.province === p.key);
  const wins = new Map<string, number>();
  for (const r of mine) if (r.winner) wins.set(r.winner.name, (wins.get(r.winner.name) ?? 0) + 1);
  const maxScore = Math.max(...p.ranking.map((r) => r.score));

  return (
    <div className="provinceview">
      <a href="#/" className="back">‹ 전체 개표 현황</a>
      <p className="kicker" style={{ color: p.color }}>
        {p.nickname}
      </p>
      <h1>{p.name} 광역 집계</h1>
      <p className="sub">
        아래 순위는 이 방송이 계산한 것이 아니라 <b>GenRank.com 공식 순위</b>({p.week} 주, 측정 방식 {p.methodologyVersion})입니다. 선거구 {p.districts.length}곳의
        답을 GenRank.com이 4주 동안 모아 점수를 매긴 결과예요.
      </p>
      <ol className="official">
        {p.ranking.map((r) => {
          const move = r.previousRank == null ? 'new' : r.previousRank - r.rank;
          return (
            <li key={r.id}>
              <span className="o-rank">{r.rank}</span>
              <span className="o-name">
                <a href={`#/b/${encodeURIComponent(r.name)}`} title={`${r.name} 브랜드 성적표`}>
                  {r.name}
                </a>
                {wins.get(r.name) ? <em>선거구 {wins.get(r.name)}곳 당선</em> : null}
              </span>
              <div className="bar">
                <i style={{ width: `${(r.score / maxScore) * 100}%`, background: p.color }} />
              </div>
              <span className={`o-move ${move === 'new' ? 'new' : move > 0 ? 'up' : move < 0 ? 'down' : ''}`}>
                {move === 'new' ? '신규' : move > 0 ? `▲${move}` : move < 0 ? `▼${-move}` : '–'}
              </span>
            </li>
          );
        })}
      </ol>
      <h2>이 광역의 선거구</h2>
      <div className="tiles">
        {mine.map((r) => (
          <a key={r.district.slug} href={`#/d/${r.district.slug}`} className={`tile ${r.kind} ${r.unanimous ? 'sweep' : ''}`}>
            <span className="tile-q">{r.district.text}</span>
            <b className="tile-w">{r.winner?.name ?? '무효'}</b>
          </a>
        ))}
      </div>
      <p className="dim">출처: GenRank.com · {b.week}</p>
    </div>
  );
}
