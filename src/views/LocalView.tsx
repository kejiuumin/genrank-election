import { modelLabel } from '../data';
import { backersOf, type Result } from '../election';
import { STATION_COLORS, inkOn } from '../colors';
import type { Broadcast, Local } from '../types';

/** 시도 블록의 대략적인 자리 (지도 모양 카토그램, 실제 경계가 아님) */
const AREAS = `
  "인천 서울 서울 강원"
  "인천 경기 경기 강원"
  "충남 세종 충북 경북"
  "충남 대전 충북 경북"
  "전북 전북 대구 경북"
  "광주 전남 경남 울산"
  "제주 전남 경남 부산"`;

/** 휴대폰에서 위→아래로 볼 순서 */
const ORDER = ['서울', '인천', '경기', '강원', '충남', '세종', '대전', '충북', '경북', '전북', '대구', '광주', '전남', '경남', '울산', '부산', '제주'];

const SHORT: Record<string, string> = {
  서울특별시: '서울', 부산광역시: '부산', 대구광역시: '대구', 인천광역시: '인천', 광주광역시: '광주', 대전광역시: '대전', 울산광역시: '울산',
  세종특별자치시: '세종', 경기도: '경기', 강원특별자치도: '강원', 충청북도: '충북', 충청남도: '충남', 전북특별자치도: '전북', 전라남도: '전남',
  경상북도: '경북', 경상남도: '경남', 제주특별자치도: '제주',
};

export default function LocalView({ b, local, results }: { b: Broadcast; local: Local; results: Result[] }) {
  const colorOf = (model: string) => STATION_COLORS[Math.max(0, b.models.findIndex((m) => m.id === model)) % STATION_COLORS.length];
  const rows = local.districts
    .map((slug) => results.find((r) => r.district.slug === slug))
    .filter((r): r is Result => Boolean(r?.district.region))
    .map((r) => ({ r, backers: backersOf(r) }));

  const bySido = new Map<string, typeof rows>();
  for (const row of rows) {
    const k = SHORT[row.r.district.region!.sido] ?? row.r.district.region!.sido;
    bySido.set(k, [...(bySido.get(k) ?? []), row]);
  }
  for (const list of bySido.values()) list.sort((a, c) => (a.r.district.region!.level === 'sido' ? -1 : c.r.district.region!.level === 'sido' ? 1 : 0));

  const agreed = rows.filter((x) => x.backers.length >= 2).length;
  const solo = rows.filter((x) => x.backers.length === 1);
  const soloBy = b.models
    .map((m) => ({ m, n: solo.filter((x) => x.backers[0] === m.id).length }))
    .filter((x) => x.n)
    .sort((a, c) => c.n - a.n);
  const flips = rows.filter((x) => x.r.kind === 'flip').length;

  return (
    <div className="localview">
      <a href="#/" className="back">‹ 총선 개표 현황</a>
      <p className="kicker">지방선거 · {local.name}</p>
      <h1>
        “OO 카페 추천해 줘”
        <br />
        <span>{rows.length}개 지역, AI 투표소는 어디를 뽑았나</span>
      </h1>
      <p className="sub">
        GenRank.com이 지역마다 AI 6곳에 물은 질문을 지역 선거구로 봅니다. 개표 규칙은 총선과 같습니다. 타일을 누르면 그 지역 개표를 볼 수 있습니다.
      </p>

      <div className="scoreboard">
        <div className="stat">
          <b>{rows.length}</b>
          <span>지역 선거구</span>
        </div>
        <div className="stat">
          <b>{agreed}</b>
          <span>AI 2곳 이상이 같은 1위 (합의 당선)</span>
        </div>
        <div className="stat hot">
          <b>{solo.length}</b>
          <span>AI 한 곳의 1위가 그대로 당선</span>
        </div>
        <div className="stat">
          <b>{flips}</b>
          <span>지난주와 당선 카페가 바뀜</span>
        </div>
      </div>

      {soloBy.length > 0 && (
        <p className="finding">
          AI 한 곳이 혼자 정한 {solo.length}곳 중 <b>{modelLabel(soloBy[0].m.id)}</b>가 {soloBy[0].n}곳을 정했습니다. 투표소마다 1위가 다 다르면 의석이 가장 많은 AI의
          1위가 당선되기 때문입니다. <a href="#/reform">규칙을 바꿔 보기 ›</a>
        </p>
      )}

      <div className="legend">
        <span className="lg agree">합의 당선</span>
        {b.models.map((m) => (
          <span key={m.id} className="lg" style={{ ['--c' as string]: colorOf(m.id) }}>
            {modelLabel(m.id)} 단독
          </span>
        ))}
        <span className="lg flipline">흰 테두리 = 지난주와 바뀜</span>
      </div>

      <div className="koreamap" style={{ gridTemplateAreas: AREAS }}>
        {[...bySido.entries()].sort((a, c) => ORDER.indexOf(a[0]) - ORDER.indexOf(c[0])).map(([sido, list]) => (
          <section key={sido} className="sido" style={{ gridArea: sido }}>
            <h3>{sido}</h3>
            <div className="sido-tiles">
              {list.map(({ r, backers }) => {
                const agree = backers.length >= 2;
                const reg = r.district.region!;
                return (
                  <a
                    key={r.district.slug}
                    href={`#/d/${r.district.slug}`}
                    className={`ltile ${agree ? 'agree' : ''} ${r.kind === 'flip' ? 'flip' : ''}`}
                    style={agree || !backers[0] ? undefined : { background: colorOf(backers[0]), color: inkOn(colorOf(backers[0])) }}
                    title={`「${r.district.text}」 ${r.winner?.name ?? '무효'} · ${agree ? `AI ${backers.length}곳 합의` : backers[0] ? `${modelLabel(backers[0])} 단독` : ''}`}
                  >
                    <span className="lt-r">{reg.level === 'sido' ? `${sido} 전체` : reg.name}</span>
                    <b className="lt-w">{r.winner?.name ?? '무효'}</b>
                    <span className="sr-only">
                      {agree ? `AI ${backers.length}곳 합의 당선` : backers[0] ? `${modelLabel(backers[0])} 단독 결정` : ''}
                      {r.kind === 'flip' ? ', 지난주와 바뀜' : ''}
                    </span>
                  </a>
                );
              })}
            </div>
          </section>
        ))}
      </div>
      <p className="rule">
        지도 모양은 시도 위치를 대략 맞춘 배치이며 실제 경계가 아닙니다. 당선 카페는 이 방송의 개표 규칙(투표소별 1위에게 의석 몰아주기)으로 정한 것이고 맛·품질 순위가
        아닙니다. 출처: GenRank.com
      </p>
    </div>
  );
}
