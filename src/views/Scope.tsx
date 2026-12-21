import type { Broadcast } from '../types';

/** 표본 안내: 이 방송은 GenRank.com 측정 질문 중 일부만 다룬다 */
export default function Scope({ b }: { b: Broadcast }) {
  const national = b.districts.filter((d) => !d.region).length;
  const local = b.districts.length - national;
  return (
    <details className="scope">
      <summary>
        <b>표본 안내</b> GenRank.com이 이번 주 측정한 한국어 질문 {b.run.questions.toLocaleString()}개 중 {b.districts.length}개만 다룹니다. AI 전체의 추천
        성향으로 넓혀 읽지 마세요.
      </summary>
      <p>
        고른 질문: 누구나 AI에게 물어볼 만한 생활 소비 9개 분야(외식 프랜차이즈 · 커피 · 라면 · 과자 · 음료 · 한국 드라마 · 한국 영화 · 운동화 · 맥주)의 질문{' '}
        {national}개와, '카페 추천' 지역 질문 {local}개입니다. 의료 · 금융 · 여행 · 전자제품처럼 다른 분야에서는 AI들의 합의 정도나 출처 습관이 다를 수 있습니다. 이
        방송의 숫자는 이 {b.districts.length}개 질문, {b.run.weekStart} 주 한 번의 측정에 대한 것입니다.
      </p>
    </details>
  );
}
