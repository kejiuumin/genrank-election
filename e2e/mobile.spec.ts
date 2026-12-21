import { expect, test } from '@playwright/test';
import { B, SAMPLE } from './helpers';

// TC-N01 휴대폰 폭에서 가로로 넘치는 화면이 없다
for (const url of ['./#/', `./#/d/${SAMPLE.district.slug}`, `./#/local/${B.locals?.[0]?.key ?? ''}`, './#/reform', './#/ai', `./#/p/${B.provinces[0].key}`, './#/b', './#/b/BBQ']) {
  test(`가로 넘침 없음: ${url}`, async ({ page }) => {
    await page.goto(url);
    await expect(page.locator('main h1, main .district-title').first()).toBeVisible();
    const [sw, iw] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    expect(sw).toBeLessThanOrEqual(iw);
  });
}
