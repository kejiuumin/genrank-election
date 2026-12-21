import { expect, test } from '@playwright/test';
import { brandIndex, findBrands, stationScores } from '../src/brands';
import { B, RESULTS, watchErrors } from './helpers';

const IDX = brandIndex(RESULTS);
const BBQ = findBrands(IDX, 'bbq', 1)[0];

test('TC-F22 검색창에 브랜드를 치면 브랜드 성적표로 간다', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./#/');
  await page.getByRole('searchbox', { name: '선거구 검색' }).fill('BBQ');
  await page.locator('.brand-hit').first().click();
  await expect(page.locator('.brandview h1')).toHaveText(BBQ.name);
  expect(errors).toEqual([]);
});

test('TC-F23 브랜드 성적표 숫자가 자료와 같다', async ({ page }) => {
  await page.goto(`./#/b/${encodeURIComponent(BBQ.name)}`);
  await expect(page.locator('.stat').first().locator('b')).toHaveText(String(BBQ.seats.length));
  await expect(page.locator('.rank-table tbody tr')).toHaveCount(BBQ.seats.length);
  const s = stationScores(BBQ, B.models);
  await expect(page.locator('.ai-score li')).toHaveCount(B.models.length);
  await expect(page.locator('.ai-score li').first().locator('.as-num b')).toHaveText(String(s[0].firsts));
});

test('TC-F24 근거 출처는 답변 원문을 열어 모은다', async ({ page }) => {
  await page.goto(`./#/b/${encodeURIComponent(BBQ.name)}`);
  await expect(page.locator('.domains.big li').first()).toBeVisible();
  await expect(page.locator('.domains.big li').first()).toContainText('회');
});

test('TC-F25 없는 브랜드 주소는 안내를 보인다', async ({ page }) => {
  await page.goto(`./#/b/${encodeURIComponent('없는브랜드xyz')}`);
  await expect(page.getByText('오른 답이 없습니다')).toBeVisible();
  await page.getByRole('link', { name: '다른 브랜드 찾기' }).click();
  await expect(page.locator('.brand-list li').first()).toBeVisible();
});

test('TC-F26 광역 순위의 브랜드 이름에서 성적표로 간다', async ({ page }) => {
  const p = B.provinces[0];
  await page.goto(`./#/p/${p.key}`);
  await page.locator('.o-name a').first().click();
  await expect(page.locator('.brandview h1')).toBeVisible();
});

test('TC-F27 1위로 꼽힌 적 없는 브랜드는 가장 강한 투표소를 지어내지 않는다', async ({ page }) => {
  const zero = [...IDX.values()].find((x) => stationScores(x, B.models).every((s) => s.firsts === 0) && x.seats.length >= 2)!;
  await page.goto(`./#/b/${encodeURIComponent(zero.name)}`);
  await expect(page.locator('.stat').nth(3)).toContainText('없음');
});
