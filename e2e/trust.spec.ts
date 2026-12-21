import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { runRule } from '../src/reform';
import { evidenceOf } from '../src/trust';
import { B, NATIONAL, SAMPLE } from './helpers';

const open = async (page: import('@playwright/test').Page, slug: string) => {
  await page.goto(`./#/d/${slug}`);
  await page.getByRole('button', { name: '결과 바로 보기' }).click();
  await expect(page.locator('.trust')).toBeVisible();
};

test('TC-F28 개표가 끝나면 합의·순위 전체·근거·최신성을 따로 보여 준다', async ({ page }) => {
  await open(page, SAMPLE.district.slug);
  const valid = SAMPLE.district.stations.filter((s) => s.status === 'ok' && s.ballot.length).length;
  await expect(page.locator('.trust-grid > div')).toHaveCount(4);
  await expect(page.locator('.trust-grid > div').first()).toContainText(`${valid}곳 중`);
  const det = JSON.parse(readFileSync(`public/data/${B.week}/d/${SAMPLE.district.slug}.json`, 'utf8'));
  const e = evidenceOf(SAMPLE, det);
  await expect(page.locator('.trust-grid > div').nth(2)).toContainText(`사이트 ${e.domains}곳`);
  await expect(page.locator('.trust-grid > div').nth(3)).toContainText('판단하지 않습니다');
  await expect(page.locator('.trust-grid > div').nth(3)).toContainText(`${Number(B.week.slice(5, 7))}/${Number(B.week.slice(8, 10))}`);
});

test('TC-F29 순위 점수제로 1위가 바뀌는 선거구는 그 사실을 알린다', async ({ page }) => {
  const r = NATIONAL.find((x) => runRule(x.district, B.models, 'points')[0]?.id !== x.winner?.id);
  test.skip(!r, '바뀌는 선거구 없음');
  await open(page, r!.district.slug);
  const p = runRule(r!.district, B.models, 'points')[0];
  await expect(page.locator('.trust-grid .diff')).toHaveText(p.name);
});

test('TC-F30 홈에 표본 안내가 있고, 펼치면 고른 기준이 보인다', async ({ page }) => {
  await page.goto('./#/');
  const s = page.locator('.scope');
  await expect(s).toContainText(`${B.run.questions.toLocaleString()}개 중 ${B.districts.length}개`);
  await s.locator('summary').click();
  await expect(s).toContainText('생활 소비 9개 분야');
});
