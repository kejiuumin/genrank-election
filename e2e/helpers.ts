import { readFileSync } from 'node:fs';
import { expect, type Page } from '@playwright/test';
import { resultOf } from '../src/election';
import type { Broadcast } from '../src/types';

// 테스트는 실제 배포 자료(public/data)를 읽어 기대값을 계산한다. 주가 바뀌어도 그대로 돈다
const index = JSON.parse(readFileSync('public/data/index.json', 'utf8')) as { latest: string; weeks: string[] };
export const WEEK = index.latest;
export const B = JSON.parse(readFileSync(`public/data/${WEEK}/broadcast.json`, 'utf8')) as Broadcast;
for (const d of B.districts) for (const s of d.stations) for (const c of s.ballot) c.name = d.names[c.id] ?? c.id;
export const RESULTS = B.districts.map((d) => resultOf(d, B.models, B.weekVersions));
export const NATIONAL = RESULTS.filter((r) => !r.district.region);
export const LOCAL = RESULTS.filter((r) => r.district.region);
/** 유효 투표소가 많고 당선자가 있는 선거구 하나 */
export const SAMPLE = NATIONAL.find((r) => r.winner && r.district.stations.filter((s) => s.status === 'ok').length >= 5)!;

/** 콘솔 오류·페이지 예외를 모은다 */
export function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
}

export async function gotoDistrict(page: Page, slug = SAMPLE.district.slug) {
  await page.goto(`./#/d/${slug}`);
  await expect(page.locator('.district-title')).toBeVisible();
}

export async function showResult(page: Page) {
  await page.getByRole('button', { name: '결과 바로 보기' }).click();
  await expect(page.locator('.call.confirmed')).toBeVisible();
}
