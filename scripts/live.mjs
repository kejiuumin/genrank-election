// 일요일 측정 중 GenRank.com /runs 를 한 번 불러 전국 개표율을 public/data/live.json 에 적는다.
// 새 주 측정이 끝났는데 아직 그 주 개표 자료가 없으면 GITHUB_OUTPUT 에 needs_snapshot=true 를 남긴다.
import { appendFile, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';

const BASE = 'https://www.genrank.com/api/v2';
const DATA = new URL('../public/data/', import.meta.url);

async function apiKey() {
  if (process.env.GENRANK_API_KEY) return process.env.GENRANK_API_KEY.trim();
  const envFile = new URL('../.env', import.meta.url);
  if (existsSync(envFile)) {
    const line = (await readFile(envFile, 'utf8')).split(/\r?\n/).find((l) => l.startsWith('GENRANK_API_KEY='));
    if (line) return line.slice('GENRANK_API_KEY='.length).trim();
  }
  throw new Error('GENRANK_API_KEY가 없습니다 (.env 또는 환경 변수)');
}

const res = await fetch(`${BASE}/runs?language=ko&weeks=2`, { headers: { Authorization: `Bearer ${await apiKey()}` } });
if (!res.ok) throw new Error(`${res.status} /runs`);
const { runs } = await res.json();
const national = runs.filter((r) => r.scope === 'national').sort((a, b) => b.week_start.localeCompare(a.week_start));
const latest = national[0];

const live = {
  checkedAt: new Date().toISOString(),
  source: 'GenRank.com',
  run: latest && {
    week: latest.week_start,
    status: latest.status,
    total: latest.questions_total,
    completed: latest.questions_completed,
    startedAt: latest.started_at,
    completedAt: latest.completed_at ?? null,
  },
};
// 진행 상황이 그대로면 파일을 건드리지 않는다 (확인할 때마다 커밋이 쌓이지 않게)
const file = new URL('live.json', DATA);
const prev = existsSync(file) ? JSON.parse(await readFile(file, 'utf8')) : null;
if (JSON.stringify(prev?.run) !== JSON.stringify(live.run)) await writeFile(file, JSON.stringify(live, null, 1) + '\n');

const index = JSON.parse(await readFile(new URL('index.json', DATA), 'utf8'));
const lastDone = national.find((r) => r.status === 'completed')?.week_start;
const needs = Boolean(lastDone && lastDone > index.latest);
console.log(`run ${latest?.week_start} ${latest?.status} ${latest?.questions_completed}/${latest?.questions_total} · 방송 자료 ${index.latest} · 새 자료 필요 ${needs}`);
if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `needs_snapshot=${needs}\n`);
