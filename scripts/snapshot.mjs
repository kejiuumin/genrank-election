// 한 주의 개표 자료를 GenRank.com API에서 받아 public/data/에 JSON으로 저장한다.
// 사이트는 이 JSON만 읽으므로 방문자가 많아도 API를 부르지 않는다.
// 사용: GENRANK_API_KEY=grk_... node scripts/snapshot.mjs  (또는 .env 에 키)
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { LOCALS, PROVINCES } from './provinces.mjs';
import { writeSplit } from './split.mjs';

const BASE = 'https://www.genrank.com/api/v2';
const OUT = new URL('../public/data/', import.meta.url);

async function apiKey() {
  if (process.env.GENRANK_API_KEY) return process.env.GENRANK_API_KEY.trim();
  const envFile = new URL('../.env', import.meta.url);
  if (existsSync(envFile)) {
    const line = (await readFile(envFile, 'utf8')).split(/\r?\n/).find((l) => l.startsWith('GENRANK_API_KEY='));
    if (line) return line.slice('GENRANK_API_KEY='.length).trim();
  }
  throw new Error('GENRANK_API_KEY가 없습니다 (.env 또는 환경 변수)');
}

const KEY = await apiKey();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let calls = 0;
let quotaLeft = Infinity;
// 한 번 받는 데 드는 한도: 호출 약 190 + 묶음 조회의 질문 수(약 150). 넉넉히 잡는다
const NEEDED = 420;

// 분당 한도(30)를 넘지 않게 2.1초 간격. 429면 Retry-After만큼 기다렸다 다시.
async function get(path, query = {}) {
  const url = new URL(BASE + path);
  for (const [k, v] of Object.entries({ language: 'ko', ...query })) url.searchParams.set(k, String(v));
  for (let attempt = 0; attempt < 4; attempt++) {
    await sleep(2100);
    const res = await fetch(url, { headers: { Authorization: `Bearer ${KEY}` } });
    calls++;
    const left = res.headers.get('x-quota-remaining');
    if (left !== null) quotaLeft = Number(left);
    if (res.status === 429) {
      const wait = Number(res.headers.get('Retry-After') ?? 60);
      if (wait > 300) throw new Error(`한도 소진: ${path} (Retry-After ${wait}s)`);
      await sleep(wait * 1000);
      continue;
    }
    if (!res.ok) throw new Error(`${res.status} ${path}: ${(await res.text()).slice(0, 200)}`);
    return res.json();
  }
  throw new Error(`재시도 실패: ${path}`);
}

const pickEntity = (e) => ({ id: e.id, name: e.name, rank: e.rank });

// 질문 history에서 특정 주의 AI별 결과(언급 여부·순위)를 꺼낸다.
function weekBallots(history, week) {
  const byModel = {};
  for (const p of history.points ?? []) {
    if (p.week_start !== week || !p.model_id || !p.mentioned) continue;
    (byModel[p.model_id] ??= []).push({ id: p.entity_id, rank: p.rank });
  }
  for (const list of Object.values(byModel)) list.sort((a, b) => a.rank - b.rank);
  return byModel;
}

let SEATS = {};
// 한 주의 AI별 투표지로 이 방송 규칙(가중 승자독식)의 당선자 id
function winnerOf(ballots, names = {}) {
  const score = {};
  const mentions = {};
  for (const [model, list] of Object.entries(ballots)) {
    if (!list.length) continue;
    for (const c of list) mentions[c.id] = (mentions[c.id] ?? 0) + 1;
    const top = Math.min(...list.map((c) => c.rank));
    const firsts = list.filter((c) => c.rank === top);
    for (const c of firsts) score[c.id] = (score[c.id] ?? 0) + (SEATS[model] ?? 0) / firsts.length;
  }
  const ids = Object.keys(mentions);
  ids.sort((a, b) => (score[b] ?? 0) - (score[a] ?? 0) || mentions[b] - mentions[a] || (names[a] ?? a).localeCompare(names[b] ?? b, 'ko'));
  return ids[0] ?? null;
}

async function toDistrict(res, province) {
  const history = await get(`/questions/${res.question.slug}/history`, { weeks: 8 });
  const weeks = [...new Set((history.points ?? []).map((p) => p.week_start))].sort();
  const prevWeek = weeks.filter((w) => w < res.week_start).at(-1) ?? null;
  const names = Object.fromEntries([...(res.entities ?? []), ...(history.entities ?? [])].map((e) => [e.id, e.name]));
  return {
    slug: res.question.slug,
    province,
    text: res.question.text,
    week: res.week_start,
    methodologyVersion: res.methodology_version,
    stations: res.responses
      .map((r) => ({
        model: r.model_id,
        measuredAt: r.measured_at,
        status: r.status,
        ballot: r.entities.map(pickEntity),
        citations: r.citations.map((c) => ({ domain: c.domain, title: c.title, url: c.url, type: c.type })),
        text: r.response_text,
      }))
      .sort((a, b) => a.measuredAt.localeCompare(b.measuredAt)),
    previous: prevWeek ? { week: prevWeek, ballots: weekBallots(history, prevWeek) } : null,
    // 지난 주들의 당선자 (최근 주부터). 연임 계산용
    past: weeks
      .filter((w) => w < res.week_start)
      .reverse()
      .map((w) => ({ week: w, winner: winnerOf(weekBallots(history, w), names) })),
    names,
  };
}

async function main() {
  const runs = await get('/runs');
  if (quotaLeft < NEEDED) {
    // 중간에 끊겨 반쪽 자료가 되지 않게 처음부터 멈춘다. 지난 자료는 그대로 남는다
    throw new Error(`오늘 남은 API 한도 ${quotaLeft}건 < 필요 ${NEEDED}건. 한도가 풀린 뒤 다시 실행하세요`);
  }
  const done = runs.runs.find((r) => r.status === 'completed' && r.scope === 'national');
  const week = done.week_start;
  const [models, methodology] = [await get('/models'), await get('/methodology')];
  SEATS = Object.fromEntries(models.models.map((m) => [m.model_id, Math.round(m.weight * 100)]));

  const provinces = [];
  const weekVersions = {};
  const districts = [];
  for (const prov of PROVINCES) {
    const qs = await get(`/categories/${prov.key}/questions`, { limit: 50 });
    const ranking = await get(`/categories/${prov.key}/rankings`, { limit: 10 });
    if (!Object.keys(weekVersions).length) {
      const hist = await get(`/categories/${prov.key}/history`, { weeks: 12, top: 1 });
      for (const w of hist.weeks) weekVersions[w.week_start] = w.methodology_version;
    }
    const slugs = qs.questions.filter((q) => q.status === 'active' && !q.region_id).map((q) => q.slug).slice(0, prov.max ?? 8);
    console.log(`${prov.key}: ${slugs.length}/${qs.total} questions`);
    if (!slugs.length) continue;
    provinces.push({
      key: prov.key,
      name: qs.category.name_ko,
      nickname: prov.nickname,
      color: prov.color,
      week: ranking.week_start,
      previousWeek: ranking.previous_week,
      methodologyVersion: ranking.methodology_version,
      ranking: ranking.rankings.map((r) => ({ id: r.id, name: r.name, rank: r.rank, previousRank: r.previous_rank, score: r.score })),
      districts: slugs,
    });
    const bulk = await get('/questions/results', { slugs: slugs.join(',') });
    for (const res of bulk.results) districts.push(await toDistrict(res, prov.key));
  }

  // 지방선거
  const { regions } = await get('/regions');
  const regionById = Object.fromEntries(regions.map((r) => [r.id, r]));
  const locals = [];
  for (const loc of LOCALS) {
    const regs = regions.filter((r) => r.leaves.some((l) => l.key === loc.key && l.published));
    const slugs = regs.map((r) => `${loc.key}--${r.slug}`);
    const got = [];
    for (let i = 0; i < slugs.length; i += 50) {
      const bulk = await get('/questions/results', { slugs: slugs.slice(i, i + 50).join(',') });
      for (const res of bulk.results) {
        const r = regionById[res.question.region_id];
        if (!r) continue;
        const sido = r.level === 'sido' ? r : regionById[r.parent_id];
        const d = await toDistrict(res, `local:${loc.key}`);
        d.region = { id: r.id, name: r.name_ko, level: r.level, sido: sido?.name_ko ?? r.name_ko };
        districts.push(d);
        got.push(d.slug);
      }
    }
    console.log(`지방선거 ${loc.key}: ${got.length}/${slugs.length} regions`);
    locals.push({ key: loc.key, name: loc.name, nickname: loc.nickname, districts: got });
  }

  const broadcast = {
    week,
    generatedAt: new Date().toISOString(),
    source: 'GenRank.com',
    run: { weekStart: done.week_start, startedAt: done.started_at, completedAt: done.completed_at, questions: done.questions_total },
    models: models.models.map((m) => ({ id: m.model_id, name: m.name, provider: m.provider, weight: m.weight })),
    weekVersions,
    methodology: { current: methodology.current, next: methodology.next, notice: methodology.changelog?.[0] ?? null },
    provinces,
    locals,
    districts,
  };
  await mkdir(new URL(`${week}/`, OUT), { recursive: true });
  await writeSplit(broadcast);
  const indexFile = new URL('index.json', OUT);
  const index = existsSync(indexFile) ? JSON.parse(await readFile(indexFile, 'utf8')) : { weeks: [] };
  index.weeks = [...new Set([week, ...index.weeks])].sort().reverse();
  index.latest = index.weeks[0];
  await writeFile(indexFile, JSON.stringify(index, null, 1));
  console.log(`week ${week}: ${provinces.length} provinces, ${districts.length} districts, ${calls} calls`);
}

await main();
