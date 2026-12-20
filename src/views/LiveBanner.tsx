import { timeKST } from '../data';
import { nextRun, useNow, type Phase } from '../live';

const kstDay = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', weekday: 'short' });

function left(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return d ? `${d}일 ${pad(h)}:${pad(m)}:${pad(sec)}` : `${pad(h)}:${pad(m)}:${pad(sec)}`;
}

export default function LiveBanner({ phase }: { phase: Phase }) {
  const now = useNow();
  if (phase.kind === 'counting') {
    return (
      <section className="livebar on">
        <div className="livebar-head">
          <span className="onair">ON AIR</span>
          <b>지금 GenRank.com이 AI 6곳에 이번 주 질문을 던지는 중</b>
          <span className="dim">{timeKST(phase.startedAt)} 시작</span>
        </div>
        <div className="progress-bar big">
          <i style={{ width: `${phase.pct}%` }} />
        </div>
        <p>
          전국 개표율 <b className="pct">{phase.pct.toFixed(1)}%</b> · 질문 {phase.done.toLocaleString()} / {phase.total.toLocaleString()}개 측정 완료. 측정이 모두
          끝나면 새 선거 결과가 이 방송에 올라옵니다. 아래는 지난주 결과입니다.
        </p>
      </section>
    );
  }
  if (phase.kind === 'tallying') {
    return (
      <section className="livebar on">
        <div className="livebar-head">
          <span className="onair">ON AIR</span>
          <b>이번 주 측정 완료 · 선거구 결과 집계 중</b>
        </div>
        <p>잠시 뒤 새 결과가 올라옵니다. 아래는 지난주 결과입니다.</p>
      </section>
    );
  }
  const next = nextRun(now);
  return (
    <section className="livebar">
      <div className="livebar-head">
        <span className="next">다음 개표방송</span>
        <b>
          {kstDay.format(next)} 00:10 · AI 6곳 일제히 투표 시작
        </b>
        <span className="countdown">{left(+next - +now)}</span>
      </div>
    </section>
  );
}
