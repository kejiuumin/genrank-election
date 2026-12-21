import { expect, test } from '@playwright/test';
import { firstPlace } from '../src/election';
import { SAMPLE, gotoDistrict, showResult } from './helpers';

const d = SAMPLE.district;

test('TC-F03 개표를 시작하면 측정 순서대로 투표소가 열리고 당선이 확정된다', async ({ page }) => {
  await gotoDistrict(page);
  await expect(page.locator('.progress b')).toHaveText('0%');
  await page.getByRole('button', { name: '▶ 개표 시작' }).click();
  const stations = page.locator('.station');
  await expect(stations.nth(0)).toHaveClass(/opened/);
  await expect(stations.nth(1)).not.toHaveClass(/opened/); // 한 번에 다 열리지 않는다
  await expect(page.locator('.call.confirmed')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('.progress b')).toHaveText('100%');
  await expect(page.locator('.call b')).toHaveText(SAMPLE.winner!.name);
  // 시각 순서
  const times = await page.locator('.st-time').allTextContents();
  expect([...times].sort()).toEqual(times);
});

test('TC-F04 멈춤·계속이 동작한다', async ({ page }) => {
  await gotoDistrict(page);
  await page.getByRole('button', { name: '▶ 개표 시작' }).click();
  await expect(page.locator('.station.opened')).toHaveCount(1);
  await page.getByRole('button', { name: /잠시 멈춤/ }).click();
  const n = await page.locator('.station.opened').count();
  await page.waitForTimeout(2500);
  await expect(page.locator('.station.opened')).toHaveCount(n);
  await page.getByRole('button', { name: /계속/ }).click();
  await expect(page.locator('.station.opened')).toHaveCount(n + 1, { timeout: 5000 });
});

test('TC-F05 결과 바로 보기와 출구조사 판정', async ({ page }) => {
  await gotoDistrict(page);
  await showResult(page);
  if (SAMPLE.incumbent) {
    const hit = SAMPLE.incumbent.id === SAMPLE.winner!.id;
    await expect(page.locator('.ep-verdict')).toHaveText(hit ? '적중' : '빗나감');
  }
  await expect(page.locator('.bars li').first().locator('.cand')).toHaveText(SAMPLE.standings[0].name);
});

test('TC-F06 투표소를 누르면 그 AI의 투표지·출처·답변 원문이 나오고 Esc로 닫힌다', async ({ page }) => {
  await gotoDistrict(page);
  await showResult(page);
  const st = d.stations.find((s) => s.status === 'ok' && s.ballot.length)!;
  const btn = page.locator('.station', { hasText: firstPlace(st.ballot).map((id) => d.names[id])[0] }).first();
  await btn.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.ballot li').first()).toContainText('1위');
  await expect(dialog.locator('.answer')).toBeVisible(); // 상세 파일을 받아 그린다
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(btn).toBeFocused(); // 초점이 원래 자리로
});

test('TC-F07 결과 카드를 만들고 PNG로 저장한다', async ({ page }) => {
  await gotoDistrict(page);
  await showResult(page);
  await page.getByRole('button', { name: '결과 카드 만들기' }).click();
  const img = page.getByRole('dialog').locator('img');
  await expect(img).toBeVisible();
  const size = await img.evaluate((el: HTMLImageElement) => [el.naturalWidth, el.naturalHeight]);
  expect(size).toEqual([1080, 1350]);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: '이미지 저장' }).click();
  expect((await download).suggestedFilename()).toMatch(/^AI총선_.*\.png$/);
});

test('TC-F08 링크 복사', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await gotoDistrict(page);
  await showResult(page);
  await page.getByRole('button', { name: '링크 복사' }).click();
  await expect(page.locator('.toast')).toHaveText('선거구 링크를 복사했어요');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(`#/d/${d.slug}`);
});

test('TC-F17 개표 전엔 결과를 숨긴 출마 후보 등록부, 개표 중엔 방금 개표 자막', async ({ page }) => {
  await gotoDistrict(page);
  const names = await page.locator('.bars .cand').allTextContents();
  expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'ko')));
  await expect(page.locator('.bars .seats').first()).toHaveText('0석');
  await page.getByRole('button', { name: '▶ 개표 시작' }).click();
  await expect(page.locator('.caption')).toContainText('방금 개표');
});
