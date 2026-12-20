import { useEffect, useMemo, useState } from 'react';
import { loadBroadcast, timeKST, weekTitle } from './data';
import { resultOf } from './election';
import { headlines } from './news';
import type { Broadcast } from './types';
import Home from './views/Home';
import DistrictView from './views/DistrictView';
import ProvinceView from './views/ProvinceView';
import LawView from './views/LawView';
import LocalView from './views/LocalView';
import ReformView from './views/ReformView';
import AiView from './views/AiView';
import Ticker from './views/Ticker';
import LiveBanner from './views/LiveBanner';
import { phaseOf, useLive } from './live';

function useHash() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const on = () => {
      setHash(location.hash);
      window.scrollTo(0, 0);
    };
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  return hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
}

export default function App() {
  const [data, setData] = useState<Broadcast | null>(null);
  const [error, setError] = useState<string | null>(null);
  const route = useHash();
  const live = useLive();

  useEffect(() => {
    loadBroadcast().then(setData, (e: Error) => setError(e.message));
  }, []);

  const results = useMemo(() => (data ? data.districts.map((d) => resultOf(d, data.models, data.weekVersions)) : []), [data]);
  const national = useMemo(() => results.filter((r) => !r.district.region), [results]);
  const news = useMemo(() => (data ? headlines(data, national) : []), [data, national]);

  if (error) return <div className="state">개표 자료를 불러오지 못했습니다. {error}</div>;
  if (!data) return <div className="state">개표소 연결 중…</div>;

  const phase = phaseOf(live, data.week);
  let view;
  if (route[0] === 'd') {
    const r = results.find((x) => x.district.slug === route[1]);
    view = r ? <DistrictView key={r.district.slug} b={data} result={r} /> : <NotFound />;
  } else if (route[0] === 'p') {
    const p = data.provinces.find((x) => x.key === route[1]);
    view = p ? <ProvinceView b={data} province={p} results={results} /> : <NotFound />;
  } else if (route[0] === 'local') {
    const l = data.locals?.find((x) => x.key === route[1]) ?? data.locals?.[0];
    view = l ? <LocalView b={data} local={l} results={results} /> : <NotFound />;
  } else if (route[0] === 'ai') {
    view = <AiView b={data} results={results} />;
  } else if (route[0] === 'reform') {
    view = <ReformView b={data} />;
  } else if (route[0] === 'law') {
    view = <LawView b={data} />;
  } else {
    view = <Home b={data} results={national} all={results} />;
  }

  return (
    <div className="shell">
      <header className="masthead">
        <a href="#/" className="logo">
          <span className="logo-box">AI</span>
          <span>
            <b>AI 추천 총선</b> 개표방송
          </span>
        </a>
        <div className="masthead-meta">
          <span className={`live ${phase.kind}`}>
            {phase.kind === 'counting' ? `개표 중 ${Math.floor(phase.pct)}%` : phase.kind === 'tallying' ? '집계 중' : '개표 완료'}
          </span>
          <span>{weekTitle(data.week)}</span>
          <span className="dim">측정 {timeKST(data.run.startedAt)}~{timeKST(data.run.completedAt)} · 질문 {data.run.questions.toLocaleString()}개</span>
        </div>
      </header>
      {(route[0] === '' || phase.kind !== 'idle') && <LiveBanner phase={phase} />}
      <main>{view}</main>
      <Ticker items={news} />
      <footer className="footer">
        <p>
          <b>출처: GenRank.com</b> · 측정 주 {data.week} · 측정 방식 {data.methodology.current.version}
        </p>
        <p>
          이 방송은 GenRank.com이 매주 AI 6개에게 같은 질문을 던져 받은 답을 선거처럼 다시 보여 줍니다. 선거구 당선자는 이 방송의 개표 규칙으로 정한 것이고,
          광역 순위만 GenRank.com 공식 순위입니다. AI가 추천한 순위일 뿐 맛·품질·판매 순위가 아닙니다.
        </p>
      </footer>
    </div>
  );
}

function NotFound() {
  return (
    <div className="state">
      없는 선거구입니다. <a href="#/">처음으로</a>
    </div>
  );
}
