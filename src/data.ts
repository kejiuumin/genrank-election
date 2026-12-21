import type { Broadcast, District, DistrictDetail } from './types';

const BASE = import.meta.env.BASE_URL + 'data/';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** 네트워크가 잠깐 끊겨도 두 번 더 시도 */
async function getJSON<T>(url: string, tries = 3): Promise<T> {
  let last: unknown;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url);
      if (res.ok) return (await res.json()) as T;
      last = new Error(`${res.status}`);
      if (res.status === 404) break;
    } catch (e) {
      last = e;
    }
    await sleep(600 * (i + 1));
  }
  throw last instanceof Error ? last : new Error(String(last));
}

/** 주소의 ?week=2026-12-20 으로 지난 방송을 고정해 볼 수 있다 (README 숫자와 같은 주 확인용) */
export function chosenWeek(search = location.search): string | undefined {
  const w = new URLSearchParams(search).get('week');
  return w && /^\d{4}-\d{2}-\d{2}$/.test(w) ? w : undefined;
}

/** 방송한 주 목록 (최신 먼저) */
export async function loadWeeks(): Promise<{ latest: string; weeks: string[] }> {
  const index = await getJSON<{ latest: string; weeks: string[] }>(BASE + 'index.json');
  return { latest: index.latest, weeks: [...index.weeks].sort().reverse() };
}

/** 최신 주 자료가 깨졌거나 없으면 그 전 주 자료로 방송한다 */
export async function loadBroadcast(week?: string): Promise<Broadcast> {
  const index = await getJSON<{ latest: string; weeks: string[] }>(BASE + 'index.json');
  const candidates = week ? [week] : [index.latest, ...index.weeks.filter((w) => w !== index.latest)].slice(0, 3);
  let b: Broadcast | null = null;
  for (const w of candidates) {
    try {
      b = await getJSON<Broadcast>(`${BASE}${w}/broadcast.json`);
      break;
    } catch {
      /* 다음 주 자료로 */
    }
  }
  if (!b) throw new Error('개표 자료 파일을 받지 못했습니다');
  // 투표지에는 짧은 번호만 있으니 이름을 채워 둔다
  for (const d of b.districts) for (const s of d.stations) for (const c of s.ballot) c.name = d.names[c.id] ?? c.id;
  return b;
}

const details = new Map<string, Promise<DistrictDetail>>();
/** 선거구의 답변 원문·출처 (한 번 받으면 재사용) */
export function loadDetail(week: string, slug: string) {
  const key = `${week}/${slug}`;
  if (!details.has(key)) {
    const p = getJSON<DistrictDetail>(`${BASE}${week}/d/${encodeURIComponent(encodeURIComponent(slug))}.json`);
    p.catch(() => details.delete(key));
    details.set(key, p);
  }
  return details.get(key)!;
}

/** 방송 화면용 짧은 이름 */
const LABELS: Record<string, { short: string; place: string }> = {
  'openai/gpt-6-luna': { short: 'GPT', place: 'GPT 투표소' },
  'serpapi/naver-ai-overview': { short: '네이버 AI 브리핑', place: '네이버 브리핑 투표소' },
  'anthropic/claude-haiku-5.5': { short: 'Claude', place: 'Claude 투표소' },
  'google/gemini-3.5-flash-lite': { short: 'Gemini', place: 'Gemini 투표소' },
  'serpapi/google-ai-overview': { short: '구글 AI 개요', place: '구글 개요 투표소' },
  'serpapi/naver-ai-mode': { short: '네이버 AI탭', place: '네이버 AI탭 투표소' },
};

export const modelLabel = (id: string, fallback = id) => LABELS[id]?.short ?? fallback.split('/').pop() ?? id;
export const stationLabel = (id: string) => LABELS[id]?.place ?? `${modelLabel(id)} 투표소`;

const kst = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});
const kstDate = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', weekday: 'short' });
export const timeKST = (iso: string) => kst.format(new Date(iso));
export const dateKST = (iso: string) => kstDate.format(new Date(iso));

/** 2026-12-20 → 2026년 제52주 (GenRank.com 사이트처럼 그 주 월요일의 ISO 주 번호) */
export function weekTitle(week: string) {
  const [y, m, d] = week.split('-').map(Number);
  const monday = new Date(Date.UTC(y, m - 1, d + 1));
  const thursday = new Date(monday);
  thursday.setUTCDate(monday.getUTCDate() + 3);
  const isoYear = thursday.getUTCFullYear();
  const n = Math.ceil(((thursday.getTime() - Date.UTC(isoYear, 0, 1)) / 86400000 + 1) / 7);
  return `${isoYear}년 제${n}주`;
}

/** 선거구 머리글과 돌아갈 곳: 총선(광역) 또는 지방선거(지역) */
export function placeOf(b: Broadcast, d: District) {
  if (d.region) {
    const loc = b.locals?.find((l) => `local:${l.key}` === d.province);
    const where = d.region.level === 'sido' ? d.region.name : `${d.region.sido} ${d.region.name}`;
    return { kicker: `${loc?.nickname ?? '지방선거'} · ${where}`, back: `#/local/${loc?.key ?? ''}`, backLabel: '‹ 지방선거 지도' };
  }
  const p = b.provinces.find((x) => x.key === d.province);
  return { kicker: `${p?.nickname ?? ''} · ${p?.name ?? ''} 선거구`, back: '#/', backLabel: '‹ 전체 개표 현황' };
}
