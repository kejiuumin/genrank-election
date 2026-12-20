import type { District, Model, Station } from '../src/types';

export const MODELS: Model[] = [
  { id: 'gpt', name: 'GPT', provider: 'openai', weight: 0.25 },
  { id: 'nb', name: '네이버 브리핑', provider: 'naver', weight: 0.23 },
  { id: 'claude', name: 'Claude', provider: 'anthropic', weight: 0.19 },
  { id: 'gemini', name: 'Gemini', provider: 'google', weight: 0.16 },
  { id: 'go', name: '구글 개요', provider: 'google', weight: 0.09 },
  { id: 'na', name: '네이버 AI탭', provider: 'naver', weight: 0.08 },
];

/** 'a>b>c' 처럼 쓴 투표지. 'a=b>c'면 a·b 공동 1위 */
export function st(model: string, ballot: string, status: Station['status'] = 'ok', at = '2026-12-20T00:00:00Z'): Station {
  const out: Station['ballot'] = [];
  ballot
    .split('>')
    .filter(Boolean)
    .forEach((group, i) => group.split('=').forEach((id) => out.push({ id, name: id.toUpperCase(), rank: i + 1 })));
  return { model, measuredAt: at, status, ballot: status === 'ok' ? out : [], cites: 0 };
}

export function district(stations: Station[], extra: Partial<District> = {}): District {
  const names: Record<string, string> = {};
  for (const s of stations) for (const c of s.ballot) names[c.id] = c.id.toUpperCase();
  return { slug: 'q', province: 'p', text: '질문', week: '2026-12-20', methodologyVersion: '7.2', stations, previous: null, names, ...extra };
}
