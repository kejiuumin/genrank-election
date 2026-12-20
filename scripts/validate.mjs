// 배포 전 개표 자료 검사: 모양이 맞지 않거나 키가 섞였으면 실패해서 배포를 막는다.
// 사용: node scripts/validate.mjs
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DATA = fileURLToPath(new URL('../public/data/', import.meta.url));
const errors = [];
const fail = (m) => errors.push(m);

// 1) 키가 섞이지 않았는지 (데이터 폴더 전체)
const walk = (dir) => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));
for (const f of walk(DATA)) if (/grk_[A-Za-z0-9]{8,}/.test(readFileSync(f, 'utf8'))) fail(`API 키로 보이는 문자열: ${f}`);

// 2) 최신 주 개표 자료 모양
const index = JSON.parse(readFileSync(join(DATA, 'index.json'), 'utf8'));
if (!/^\d{4}-\d{2}-\d{2}$/.test(index.latest ?? '')) fail('index.json latest 형식');
const b = JSON.parse(readFileSync(join(DATA, index.latest, 'broadcast.json'), 'utf8'));
if (b.week !== index.latest) fail(`주가 다름: ${b.week} ≠ ${index.latest}`);
if (b.source !== 'GenRank.com') fail('출처 표기 없음');
if (!b.split) fail('선거구별로 나누지 않은 파일');
const weights = b.models.reduce((s, m) => s + m.weight, 0);
if (b.models.length < 2 || Math.abs(weights - 1) > 0.02) fail(`AI 가중치 합 ${weights}`);
const modelIds = new Set(b.models.map((m) => m.id));
if (!b.provinces.length) fail('광역 없음');

const slugs = new Set();
for (const d of b.districts) {
  const at = `선거구 ${d.slug}`;
  if (slugs.has(d.slug)) fail(`${at}: 중복`);
  slugs.add(d.slug);
  if (!d.text) fail(`${at}: 질문 없음`);
  if (!d.stations.length) fail(`${at}: 투표소 없음`);
  if (!d.stations.some((s) => s.status === 'ok' && s.ballot.length)) fail(`${at}: 유효 투표소 없음`);
  for (const s of d.stations) {
    if (!modelIds.has(s.model)) fail(`${at}: 모르는 AI ${s.model}`);
    if (Number.isNaN(Date.parse(s.measuredAt))) fail(`${at}: 측정 시각`);
    for (const c of s.ballot) if (!(c.id in d.names)) fail(`${at}: 이름 없는 후보 ${c.id}`);
    if ('text' in s) fail(`${at}: 답변 원문이 본 파일에 남음`);
  }
  for (const list of Object.values(d.previous?.ballots ?? {})) for (const c of list) if (!(c.id in d.names)) fail(`${at}: 지난주 후보 이름 없음`);
  const detailFile = join(DATA, b.week, 'd', `${encodeURIComponent(d.slug)}.json`);
  if (!existsSync(detailFile)) fail(`${at}: 상세 파일 없음`);
  else {
    const detail = JSON.parse(readFileSync(detailFile, 'utf8'));
    for (const s of Object.values(detail.stations))
      for (const c of s.citations) if (c.url && !/^https?:\/\//i.test(c.url)) fail(`${at}: http(s)가 아닌 출처 주소`);
  }
}
for (const p of b.provinces) for (const s of p.districts) if (!slugs.has(s)) fail(`광역 ${p.key}: 없는 선거구 ${s}`);
for (const l of b.locals ?? []) for (const s of l.districts) if (!slugs.has(s)) fail(`지방선거 ${l.key}: 없는 선거구 ${s}`);

const size = statSync(join(DATA, b.week, 'broadcast.json')).size;
if (size > 1.5 * 1024 * 1024) fail(`broadcast.json이 너무 큼: ${(size / 1024).toFixed(0)}KB`);

if (errors.length) {
  console.error(`개표 자료 검사 실패 ${errors.length}건\n- ` + errors.slice(0, 30).join('\n- '));
  process.exit(1);
}
console.log(`개표 자료 검사 통과: ${b.week}, 선거구 ${b.districts.length}곳, ${(size / 1024).toFixed(0)}KB`);
