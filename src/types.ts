// scripts/snapshot.mjs 가 만드는 public/data/{week}/broadcast.json 의 모양

export interface Candidate {
  id: string;
  name: string;
  rank: number;
}

export interface Citation {
  domain: string;
  title: string;
  url: string;
  type: string | null;
}

/** 투표소 = 한 AI가 이 질문에 한 답 하나 */
export interface Station {
  model: string;
  measuredAt: string;
  status: 'ok' | 'empty' | 'failed';
  ballot: Candidate[];
  /** 출처 수. 답변 원문·출처 목록은 선거구 파일(d/{slug}.json)에 따로 있다 */
  cites: number;
}

/** 선거구 파일: 투표소를 열 때만 받는다 */
export interface DistrictDetail {
  slug: string;
  week: string;
  stations: Record<string, { text: string; citations: Citation[] }>;
}

/** 선거구 = GenRank.com이 측정한 질문 하나 */
export interface District {
  slug: string;
  province: string;
  text: string;
  week: string;
  methodologyVersion: string;
  stations: Station[];
  previous: { week: string; ballots: Record<string, { id: string; rank: number }[]> } | null;
  names: Record<string, string>;
  /** 화면에서 같은 후보로 합친 이름들 (src/aliases.ts) */
  merged?: { name: string; aliases: string[] }[];
  /** 지난 주들의 당선자(이 방송 규칙), 최근 주부터 */
  past?: { week: string; winner: string | null }[];
  /** 지방선거 선거구일 때만: 측정 지역 */
  region?: { id: string; name: string; level: 'sido' | 'sigungu' | 'district'; sido: string };
}

/** 지방선거 = 한 업종의 지역별 측정 질문 묶음 */
export interface Local {
  key: string;
  name: string;
  nickname: string;
  districts: string[];
}

/** 광역 = GenRank.com 카테고리. ranking은 GenRank.com 공식 순위 그대로 */
export interface Province {
  key: string;
  name: string;
  nickname: string;
  color: string;
  week: string;
  previousWeek: string;
  methodologyVersion: string;
  ranking: { id: string; name: string; rank: number; previousRank: number | null; score: number }[];
  districts: string[];
}

export interface Model {
  id: string;
  name: string;
  provider: string;
  weight: number;
}

export interface Broadcast {
  week: string;
  generatedAt: string;
  source: string;
  run: { weekStart: string; startedAt: string; completedAt: string; questions: number };
  models: Model[];
  /** 주별 측정 방식 버전. 큰 번호가 다른 주끼리는 비교하지 않는다 */
  weekVersions: Record<string, string>;
  methodology: {
    current: { version: string; effective_from: string };
    next: { version: string; effective_from: string; announced: string } | null;
    notice: { version: string; date: string; summary: string } | null;
  };
  provinces: Province[];
  locals?: Local[];
  /** AI별 출처 습관 (scripts/split.mjs가 집계) */
  profiles?: Record<string, { answers: number; ok: number; cites: number; types: Record<string, number>; domains: { domain: string; n: number }[] }>;
  districts: District[];
}
