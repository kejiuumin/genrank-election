import { expect, test } from '@playwright/test';
import { B, NATIONAL, SAMPLE, watchErrors } from './helpers';

// TC-F01, TC-F02, TC-N07: 모든 화면이 오류 없이 열리고 출처가 보인다
const pages = [
  ['홈', './#/'],
  ['선거구', `./#/d/${SAMPLE.district.slug}`],
  ['광역', `./#/p/${B.provinces[0].key}`],
  ['지방선거', `./#/local/${B.locals?.[0]?.key ?? ''}`],
  ['개혁 시뮬레이터', './#/reform'],
  ['투표소 성향', './#/ai'],
  ['선거법', './#/law'],
] as const;

for (const [name, url] of pages) {
  test(`${name} 화면이 오류 없이 열리고 출처를 표시한다`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(url);
    await expect(page.locator('main h1, main .district-title').first()).toBeVisible();
    await expect(page.getByText('출처: GenRank.com').first()).toBeVisible();
    await expect(page.locator('.state[role=alert]')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

test('홈 집계 숫자가 자료로 계산한 값과 같다', async ({ page }) => {
  await page.goto('./#/');
  const stats = page.locator('.hero .stat b');
  await expect(stats.nth(0)).toHaveText(String(NATIONAL.length));
  await expect(stats.nth(1)).toHaveText(String(NATIONAL.filter((r) => r.kind === 'hold').length));
  await expect(stats.nth(2)).toHaveText(String(NATIONAL.filter((r) => r.kind === 'flip').length));
  await expect(stats.nth(3)).toHaveText(String(NATIONAL.filter((r) => r.unanimous).length));
});

test('없는 선거구 주소는 안내를 보여 준다', async ({ page }) => {
  await page.goto('./#/d/없는-선거구');
  await expect(page.getByText('없는 선거구입니다')).toBeVisible();
});

test('TC-F19 주소의 ?week=로 그 주 방송을 고정해 보고, 홈에 1위 갈림 숫자를 보여 준다', async ({ page }) => {
  await page.goto(`./?week=${B.week}#/`);
  await expect(page.locator('.footer')).toContainText(`측정 주 ${B.week}`);
  await expect(page.locator('.hero-fact')).toContainText(`질문 ${NATIONAL.length}개`);
  await expect(page.locator('.weeks a[aria-current]')).toHaveCount(1);
});
