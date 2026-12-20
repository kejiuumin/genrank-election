import { expect, test } from '@playwright/test';

test('TC-N06 첫 화면: 내려받는 양과 표시 시간', async ({ page }) => {
  await page.goto('./#/');
  await expect(page.locator('.hero .stat b').first()).not.toHaveText('');
  await page.waitForLoadState('networkidle');
  const m = await page.evaluate(() => {
    const res = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    const js = res.filter((r) => r.name.endsWith('.js')).reduce((s, r) => s + r.decodedBodySize, 0);
    const data = res.filter((r) => r.name.includes('/data/')).reduce((s, r) => s + r.decodedBodySize, 0);
    const lazy = res.filter((r) => /Answer|DistrictView|ReformView/.test(r.name)).length;
    return { js, data, lazy, dcl: nav.domContentLoadedEventEnd };
  });
  console.log('첫 화면', m);
  expect(m.js).toBeLessThan(300 * 1024); // 첫 화면 JS 300KB 미만
  expect(m.data).toBeLessThan(800 * 1024); // 첫 화면 자료 800KB 미만 (선거구별 분할)
  expect(m.lazy).toBe(0); // 다른 화면 코드는 아직 받지 않는다
  expect(m.dcl).toBeLessThan(3000);
});
