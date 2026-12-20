// broadcast.json 을 가볍게: AI 답변 원문과 출처는 선거구별 파일(d/{slug}.json)로 떼어 내고,
// 후보 이름표는 실제 투표지에 나온 후보만 남긴다. 투표소를 열 때만 그 선거구 파일을 받는다.
// 사용: node scripts/split.mjs 2026-12-20   (snapshot.mjs 는 저장할 때 자동으로 부른다)
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const OUT = new URL('../public/data/', import.meta.url);

const ballotName = (d, id) => d.stations.flatMap((s) => s.ballot).find((c) => c.id === id)?.name;

// AI별 출처 습관: 답변 원문을 떼어 내기 전에 집계해 둔다
function profilesOf(broadcast) {
  const out = {};
  for (const d of broadcast.districts) {
    for (const s of d.stations) {
      const p = (out[s.model] ??= { answers: 0, ok: 0, cites: 0, types: {}, domains: {} });
      p.answers++;
      if (s.status === 'ok' && s.ballot.length) p.ok++;
      for (const c of s.citations ?? []) {
        p.cites++;
        p.types[c.type ?? 'other'] = (p.types[c.type ?? 'other'] ?? 0) + 1;
        if (c.domain) p.domains[c.domain] = (p.domains[c.domain] ?? 0) + 1;
      }
    }
  }
  for (const p of Object.values(out)) {
    p.domains = Object.entries(p.domains)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([domain, n]) => ({ domain, n }));
  }
  return out;
}

// 외부에서 온 출처 주소는 http·https만 남긴다
const safeUrl = (url) => {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : null;
  } catch {
    return null;
  }
};
const MAX_TEXT = 20000;

/** 순수 함수: 가벼운 broadcast 와 선거구별 상세를 만든다 (파일은 쓰지 않음) */
export function lighten(broadcast) {
  const details = [];
  const districts = [];
  for (const d of broadcast.districts) {
    const detail = { slug: d.slug, week: d.week, stations: {} };
    // 후보 id(UUID)를 선거구 안에서만 쓰는 짧은 번호로 바꾸고, 이름은 names 한 곳에만 둔다
    const short = new Map();
    const sid = (id) => {
      if (!short.has(id)) short.set(id, short.size.toString(36));
      return short.get(id);
    };
    const stations = d.stations.map(({ text, citations, ballot, ...st }) => {
      detail.stations[st.model] = {
        text: String(text ?? '').slice(0, MAX_TEXT),
        citations: (citations ?? []).map((c) => ({ ...c, url: safeUrl(c.url) })),
      };
      return { ...st, ballot: ballot.map((c) => ({ id: sid(c.id), rank: c.rank })), cites: (citations ?? []).length };
    });
    const previous = d.previous && {
      week: d.previous.week,
      ballots: Object.fromEntries(Object.entries(d.previous.ballots).map(([m, list]) => [m, list.map((c) => ({ id: sid(c.id), rank: c.rank }))])),
    };
    const past = (d.past ?? []).map((p) => ({ week: p.week, winner: p.winner ? sid(p.winner) : null }));
    const names = Object.fromEntries([...short].map(([id, s]) => [s, d.names[id] ?? ballotName(d, id) ?? id]));
    details.push(detail);
    districts.push({ ...d, stations, previous, past, names });
  }
  return { light: { ...broadcast, districts, profiles: profilesOf(broadcast), split: true }, details };
}

export async function writeSplit(broadcast) {
  const { light, details } = lighten(broadcast);
  const dir = new URL(`${broadcast.week}/d/`, OUT);
  await mkdir(dir, { recursive: true });
  for (const detail of details) await writeFile(new URL(`${encodeURIComponent(detail.slug)}.json`, dir), JSON.stringify(detail));
  await writeFile(new URL(`${broadcast.week}/broadcast.json`, OUT), JSON.stringify(light));
  return light;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const week = process.argv[2];
  const full = JSON.parse(await readFile(new URL(`${week}/broadcast.json`, OUT), 'utf8'));
  if (full.split) throw new Error('이미 나눈 파일입니다');
  const light = await writeSplit(full);
  console.log(`${week}: 선거구 파일 ${light.districts.length}개, broadcast.json ${(JSON.stringify(light).length / 1024).toFixed(0)}KB`);
}
