import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { SAMPLE, WEEK, gotoDistrict, showResult } from './helpers';

test('TC-R01 자료를 못 받으면 안내하고, 다시 연결하면 회복한다', async ({ page }) => {
  let block = true;
  await page.route('**/broadcast.json', (r) => (block ? r.abort() : r.continue()));
  await page.goto('./#/');
  await expect(page.getByRole('alert')).toContainText('개표 자료를 불러오지 못했습니다', { timeout: 20_000 });
  block = false;
  await page.getByRole('button', { name: '다시 연결' }).click();
  await expect(page.locator('.hero h1')).toBeVisible();
});

test('TC-R02 최신 주 자료가 깨졌으면 전 주 자료로 방송한다', async ({ page }) => {
  const body = readFileSync(`public/data/${WEEK}/broadcast.json`, 'utf8');
  await page.route('**/data/index.json', (r) => r.fulfill({ json: { latest: '2099-01-04', weeks: ['2099-01-04', WEEK] } }));
  await page.route('**/2099-01-04/broadcast.json', (r) => r.fulfill({ status: 500, body: 'broken' }));
  await page.route(`**/${WEEK}/broadcast.json`, (r) => r.fulfill({ body, contentType: 'application/json' }));
  await page.goto('./#/');
  await expect(page.locator('.hero h1')).toBeVisible({ timeout: 20_000 });
});

test('TC-R03 답변 원문 파일이 없으면 투표소 창에 안내한다', async ({ page }) => {
  await page.route('**/d/*.json', (r) => r.fulfill({ status: 404, body: '' }));
  await gotoDistrict(page);
  await showResult(page);
  await page.locator('.station.opened').first().click();
  await expect(page.getByRole('dialog')).toContainText('답변 원문을 불러오지 못했습니다');
});

test('TC-R04 일요일 측정 중이면 ON AIR와 전국 개표율을 띄운다', async ({ page }) => {
  await page.route('**/data/live.json', (r) =>
    r.fulfill({ json: { checkedAt: '', run: { week: '2099-01-04', status: 'running', total: 2000, completed: 500, startedAt: '2099-01-03T15:10:00Z', completedAt: null } } }),
  );
  await page.goto('./#/');
  await expect(page.locator('.onair')).toBeVisible();
  await expect(page.locator('.live.counting')).toHaveText('개표 중 25%');
  await expect(page.locator('.livebar .pct')).toHaveText('25.0%');
});

test('TC-R05 평소엔 다음 방송까지 카운트다운', async ({ page }) => {
  await page.goto('./#/');
  await expect(page.locator('.countdown')).toHaveText(/\d{2}:\d{2}:\d{2}/);
  const a = await page.locator('.countdown').textContent();
  await page.waitForTimeout(1500);
  expect(await page.locator('.countdown').textContent()).not.toBe(a);
});

test('TC-R06 지난 선거구 링크(자료에 없는 선거구)로 와도 방송은 살아 있다', async ({ page }) => {
  await page.goto(`./#/d/${SAMPLE.district.slug}-old`);
  await expect(page.getByText('없는 선거구입니다')).toBeVisible();
  await page.getByRole('link', { name: '처음으로' }).click();
  await expect(page.locator('.hero h1')).toBeVisible();
});
