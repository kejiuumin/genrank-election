import { firstPlace, type Result, type Standing } from './election';
import { placeOf, stationLabel, weekTitle } from './data';
import { STATION_COLORS } from './colors';
import type { Broadcast } from './types';

const W = 1080;
const H = 1350;
const FONT = "'Pretendard Variable', Pretendard, 'Malgun Gothic', sans-serif";
const C = { bg: '#08112a', panel: '#101c3d', line: '#24345f', text: '#eef2ff', dim: '#9aa8cc', hot: '#ff5a36', gold: '#ffd43b', bar: '#3a5ccc' };

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number, maxLines: number) {
  const lines: string[] = [];
  let line = '';
  for (const ch of text) {
    if (ctx.measureText(line + ch).width > maxW) {
      lines.push(line);
      line = ch;
      if (lines.length === maxLines) break;
    } else line += ch;
  }
  if (lines.length < maxLines) lines.push(line);
  else lines[maxLines - 1] = lines[maxLines - 1].slice(0, -1) + '…';
  return lines;
}

function fit(ctx: CanvasRenderingContext2D, text: string, maxW: number) {
  if (ctx.measureText(text).width <= maxW) return text;
  let t = text;
  while (t && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1);
  return t + '…';
}

function round(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

const num = (n: number) => (n % 1 ? n.toFixed(1) : String(n));

/** 카드 한 줄 요약. 공동 1위도 후보 하나하나로 센다 */
export function cardSummary(answered: number, firstCandidates: number, unanimous: boolean) {
  if (unanimous) return `AI ${answered}곳이 모두 같은 후보를 1위로 골랐다`;
  if (firstCandidates <= 1) return `답한 AI ${answered}곳의 1위는 한 후보뿐이었다`;
  return `같은 질문, AI ${answered}곳이 1위로 꼽은 후보만 ${firstCandidates}명`;
}

/** 선거구 결과를 인스타 세로 비율(4:5) 카드 한 장으로 그린다 */
export async function drawCard(b: Broadcast, r: Result, seats: Record<string, number>): Promise<HTMLCanvasElement> {
  await document.fonts.ready;
  const d = r.district;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d')!;
  const f = (weight: number, size: number) => (ctx.font = `${weight} ${size}px ${FONT}`);
  const P = 72;

  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = C.hot;
  ctx.fillRect(0, 0, W, 10);

  // 방송 로고
  round(ctx, P, 52, 62, 46, 8, C.hot);
  f(900, 28);
  ctx.fillStyle = '#fff';
  ctx.textBaseline = 'middle';
  ctx.fillText('AI', P + 13, 76);
  f(800, 30);
  ctx.fillStyle = C.text;
  ctx.fillText('AI 추천 총선 개표방송', P + 80, 76);
  f(600, 26);
  ctx.fillStyle = C.dim;
  ctx.textAlign = 'right';
  ctx.fillText(weekTitle(d.week), W - P, 76);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // 선거구
  let y = 170;
  f(800, 28);
  ctx.fillStyle = C.hot;
  ctx.fillText(placeOf(b, d).kicker, P, y);
  y += 62;
  f(900, 50);
  ctx.fillStyle = C.text;
  for (const l of wrap(ctx, `「${d.text}」`, W - P * 2, 2)) {
    ctx.fillText(l, P, y);
    y += 64;
  }

  // 당선 띠
  y += 10;
  const w = r.winner;
  round(ctx, P, y, W - P * 2, 150, 20, C.hot);
  round(ctx, P + 30, y + 30, 150, 46, 10, '#fff');
  f(900, 28);
  ctx.fillStyle = C.hot;
  ctx.fillText('당선 확정', P + 47, y + 64);
  f(900, 56);
  ctx.fillStyle = '#fff';
  ctx.fillText(fit(ctx, w?.name ?? '당선자 없음', W - P * 2 - 260), P + 205, y + 74);
  const tag =
    r.kind === 'hold' ? '현역 재선 성공' : r.kind === 'flip' ? `현역 ${r.incumbent?.name} 꺾고 첫 당선` : '첫 개표';
  f(700, 28);
  ctx.fillText(fit(ctx, `${tag}${r.unanimous ? ' · 투표소 6곳 싹쓸이' : ''}  ·  ${num(w?.seats ?? 0)}석`, W - P * 2 - 60), P + 30, y + 122);
  y += 196;

  // 의석 막대
  const top: Standing[] = r.standings.slice(0, 4);
  const maxS = Math.max(50, ...top.map((s) => s.seats));
  for (const [i, s] of top.entries()) {
    f(i === 0 ? 800 : 600, 30);
    ctx.fillStyle = i === 0 ? C.gold : C.text;
    ctx.fillText(fit(ctx, s.name, 250), P, y + 30);
    round(ctx, P + 270, y + 6, 560, 32, 8, C.panel);
    if (s.seats > 0) round(ctx, P + 270, y + 6, Math.max(14, (560 * s.seats) / maxS), 32, 8, i === 0 ? C.hot : C.bar);
    f(800, 30);
    ctx.fillStyle = C.text;
    ctx.textAlign = 'right';
    ctx.fillText(`${num(s.seats)}석`, W - P, y + 32);
    ctx.textAlign = 'left';
    y += 56;
  }

  // 투표소별 1위
  y += 24;
  round(ctx, P, y, W - P * 2, 0, 0, C.line);
  ctx.fillStyle = C.line;
  ctx.fillRect(P, y, W - P * 2, 2);
  y += 52;
  f(800, 28);
  ctx.fillStyle = C.dim;
  ctx.fillText('AI 투표소별 1위', P, y);
  y += 22;
  const rowH = 52;
  for (const st of d.stations) {
    const idx = b.models.findIndex((m) => m.id === st.model);
    round(ctx, P, y + 14, 10, 30, 4, STATION_COLORS[Math.max(0, idx) % STATION_COLORS.length]);
    f(700, 27);
    ctx.fillStyle = C.text;
    ctx.fillText(stationLabel(st.model).replace(' 투표소', ''), P + 26, y + 38);
    f(600, 24);
    ctx.fillStyle = C.gold;
    ctx.fillText(`${seats[st.model] ?? 0}석`, P + 290, y + 38);
    const firsts = st.status === 'ok' && st.ballot.length ? firstPlace(st.ballot).map((id) => d.names[id] ?? id).join(' · ') : '무효';
    f(800, 28);
    ctx.fillStyle = firsts === w?.name ? C.text : C.dim;
    ctx.textAlign = 'right';
    ctx.fillText(fit(ctx, firsts, 520), W - P, y + 38);
    ctx.textAlign = 'left';
    y += rowH;
  }

  // 한 줄 요약
  const valid = d.stations.filter((s) => s.status === 'ok' && s.ballot.length);
  const firstIds = new Set(valid.flatMap((s) => firstPlace(s.ballot)));
  const line = cardSummary(valid.length, firstIds.size, r.unanimous);
  f(900, 40);
  ctx.fillStyle = C.gold;
  ctx.textAlign = 'center';
  ctx.fillText(line, W / 2, Math.max(y + 70, H - 160));
  ctx.textAlign = 'left';

  // 바닥글
  ctx.fillStyle = C.panel;
  ctx.fillRect(0, H - 112, W, 112);
  f(800, 26);
  ctx.fillStyle = C.text;
  ctx.fillText('출처: GenRank.com', P, H - 66);
  f(500, 21);
  ctx.fillStyle = C.dim;
  ctx.fillText(`${d.week} 주 측정 · 측정 방식 ${d.methodologyVersion} · 당선자는 이 방송의 개표 규칙 기준, 맛·품질 순위 아님`, P, H - 32);
  f(700, 24);
  ctx.textAlign = 'right';
  ctx.fillStyle = C.text;
  ctx.fillText('kejiuumin.github.io/genrank-election', W - P, H - 66);
  ctx.textAlign = 'left';
  return cv;
}

const fileOf = async (cv: HTMLCanvasElement, title: string) => {
  const blob = await new Promise<Blob>((ok) => cv.toBlob((x) => ok(x!), 'image/png'));
  return new File([blob], `AI총선_${title.slice(0, 20)}.png`, { type: 'image/png' });
};

/** 이 기기에서 이미지 공유(공유 시트)를 쓸 수 있나 */
export function canShareImage() {
  try {
    return Boolean(navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] }));
  } catch {
    return false;
  }
}

/** PNG로 내려받기 */
export async function saveCard(cv: HTMLCanvasElement, title: string) {
  const file = await fileOf(cv, title);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/** 공유 시트로 보내기. 취소하면 false */
export async function shareCard(cv: HTMLCanvasElement, title: string, url: string) {
  const file = await fileOf(cv, title);
  try {
    await navigator.share({ files: [file], title: 'AI 추천 총선 개표방송', text: `「${title}」 AI 6곳 개표 결과`, url });
    return true;
  } catch {
    return false;
  }
}
