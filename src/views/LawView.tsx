import type { Broadcast } from '../types';

export default function LawView({ b }: { b: Broadcast }) {
  const { current, next, notice } = b.methodology;
  return (
    <div className="law">
      <a href="#/" className="back">‹ 전체 개표 현황</a>
      <p className="kicker">선거관리 공지</p>
      <h1>선거법(측정 방식) 개정 예고</h1>
      <p>
        지금 개표는 GenRank.com 측정 방식 <b>{current.version}</b>({current.effective_from}부터)을 따릅니다.
        {next && (
          <>
            {' '}
            <b>{next.effective_from}</b>부터 <b>{next.version}</b>이 시행됩니다({next.announced} 공고).
          </>
        )}
      </p>
      <p>측정 방식의 큰 번호(예: 4.x → 7.x)가 바뀐 주끼리는 순위를 그대로 비교하면 안 됩니다. 이 방송도 그런 주를 넘어 "재선·교체"를 판정하지 않습니다.</p>
      {notice && (
        <blockquote>
          <p className="dim">GenRank.com 변경 내역 ({notice.version}, 원문)</p>
          {notice.summary}
        </blockquote>
      )}
      <p className="dim">출처: GenRank.com</p>
    </div>
  );
}
