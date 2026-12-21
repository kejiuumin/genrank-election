import { useMemo, useState } from 'react';
import type { Result } from '../election';
import { brandIndex, findBrands } from '../brands';

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, '');

/** 질문·지역·후보 이름으로 선거구 찾기 */
export default function Search({ results }: { results: Result[] }) {
  const [q, setQ] = useState('');
  const index = useMemo(
    () =>
      results.map((r) => ({
        r,
        key: norm([r.district.text, r.district.region?.name, r.district.region?.sido, ...r.standings.slice(0, 5).map((s) => s.name)].join(' ')),
      })),
    [results],
  );
  const brands = useMemo(() => brandIndex(results), [results]);
  const brandHits = q.trim().length >= 2 ? findBrands(brands, q, 2) : [];
  const words = q.trim().split(/\s+/).filter(Boolean).map(norm);
  const hits = words.length ? index.filter((x) => words.every((w) => x.key.includes(w))).slice(0, 8) : [];

  return (
    <div className="search">
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="무엇이 궁금하세요? 치킨, 라면, 해운대 카페, BBQ…"
        aria-label="선거구 검색"
        onKeyDown={(e) => {
          if (e.key === 'Enter' && hits[0]) location.hash = `#/d/${hits[0].r.district.slug}`;
        }}
      />
      {words.length > 0 && (
        <ul className="search-hits">
          {brandHits.map((x) => (
            <li key={'b-' + x.key}>
              <a href={`#/b/${encodeURIComponent(x.name)}`} className="brand-hit">
                <span>
                  <em>브랜드 성적표</em> {x.name}
                </span>
                <b>질문 {x.seats.length}개</b>
              </a>
            </li>
          ))}
          {hits.map(({ r }) => (
            <li key={r.district.slug}>
              <a href={`#/d/${r.district.slug}`}>
                <span>「{r.district.text}」</span>
                <b>{r.winner?.name ?? '무효'} 당선</b>
              </a>
            </li>
          ))}
          {!hits.length && !brandHits.length && <li className="dim none">이번 주 측정한 질문 중에는 없습니다. 다른 말로 찾아보세요.</li>}
        </ul>
      )}
    </div>
  );
}
