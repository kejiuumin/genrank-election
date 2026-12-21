import { expect, test } from '@playwright/test';
import { B, NATIONAL, RESULTS, SAMPLE, watchErrors } from './helpers';

// TC-F01, TC-F02, TC-N07: 모든 화면이 오류 없이 열리고 출처가 보인다
const pages = [
  ['홈', './#/'],
  ['선거구', `./#/d/${SAMPLE.district.slug}`],
  ['광역', `./#/p/${B.provinces[0].key}`],
  ['지방선거', `./#/local/${B.locals?.[0]?.key ?? ''}`],
  ['개혁 시뮬레이터', './#/reform'],
  ['투표소 성향', './#/ai'],
  ['선거법', './#/law'],
  ['브랜드 성적표', './#/b'],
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

test('TC-F20 같은 브랜드 후보는 하나로 합쳐 세고 합친 사실을 밝힌다', async ({ page }) => {
  const r = RESULTS.find((x) => x.district.merged?.length);
  test.skip(!r, '합친 선거구 없음');
  await page.goto(`./#/d/${r!.district.slug}`);
  await page.getByRole('button', { name: '결과 바로 보기' }).click();
  await expect(page.locator('.merged')).toContainText(r!.district.merged![0].aliases[0]);
  const names = await page.locator('.bars .cand').allTextContents();
  for (const a of r!.district.merged![0].aliases) expect(names).not.toContain(a);
});

test('TC-F21 속보 자막과 타일에 브랜드를 깎아내리는 말이 없다', async ({ page }) => {
  await page.goto('./#/');
  await expect(page.locator('.hero h1')).toBeVisible();
  const text = (await page.locator('.ticker').textContent())! + (await page.locator('#board').textContent())!;
  expect(text).not.toMatch(/낙선|독식|꺾고|장기집권|신승/);
});
