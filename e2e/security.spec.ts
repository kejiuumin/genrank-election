import { expect, test } from '@playwright/test';
import { SAMPLE, gotoDistrict, showResult } from './helpers';

test('TC-S01 배포판에 CSP가 있고 외부 출처를 허용하지 않는다', async ({ page }) => {
  await page.goto('./#/');
  const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
  expect(csp).toContain("script-src 'self'");
  expect(csp).not.toMatch(/unsafe-inline|unsafe-eval|https?:\/\//);
});

test('TC-S02 외부로 나가는 링크는 모두 noopener, javascript: 링크는 없다', async ({ page }) => {
  await gotoDistrict(page);
  await showResult(page);
  await page.locator('.station.opened').first().click();
  await expect(page.getByRole('dialog').locator('.answer')).toBeVisible();
  const links = await page.locator('a[href]').evaluateAll((as) => as.map((a) => [a.getAttribute('href'), a.getAttribute('target'), a.getAttribute('rel')]));
  for (const [href, target, rel] of links) {
    expect(href!.toLowerCase().startsWith('javascript:')).toBe(false);
    if (target === '_blank') expect(rel).toContain('noopener');
  }
});

test('TC-S03 악성 답변(스크립트·이미지·javascript: 링크)이 와도 실행되지 않는다', async ({ page }) => {
  const evil = '<script>window.__pwned=1</script><img src=x onerror="window.__pwned=2">\n\n[눌러](javascript:window.__pwned=3) ![t](https://evil.example/t.png)';
  await page.route('**/d/*.json', (r) =>
    r.fulfill({
      json: {
        slug: SAMPLE.district.slug,
        week: SAMPLE.district.week,
        stations: Object.fromEntries(SAMPLE.district.stations.map((s) => [s.model, { text: evil, citations: [{ domain: 'x', title: '악성 출처', url: 'javascript:window.__pwned=4', type: null }] }])),
      },
    }),
  );
  await page.route('https://evil.example/**', (r) => r.abort());
  await gotoDistrict(page);
  await showResult(page);
  await page.locator('.station.opened').first().click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.locator('.answer')).toBeVisible();
  await expect(dialog.locator('.answer img, .answer script')).toHaveCount(0);
  await expect(dialog.locator('a[href^="javascript"]')).toHaveCount(0);
  await dialog.getByText('눌러').click();
  await dialog.getByText('악성 출처').click();
  expect(await page.evaluate(() => (window as unknown as { __pwned?: number }).__pwned)).toBeUndefined();
});

test('TC-S04 브라우저가 받는 파일에 API 키가 없다', async ({ page }) => {
  const bodies: string[] = [];
  page.on('response', async (r) => {
    if (r.url().startsWith('http://localhost:4173')) bodies.push(await r.text().catch(() => ''));
  });
  await gotoDistrict(page);
  await showResult(page);
  await page.locator('.station.opened').first().click();
  await expect(page.getByRole('dialog').locator('.answer')).toBeVisible();
  expect(bodies.length).toBeGreaterThan(3);
  for (const b of bodies) expect(b).not.toMatch(/grk_[A-Za-z0-9]{8,}|GENRANK_API_KEY=/);
});

test('TC-S05 외부 서버로 나가는 요청이 없다 (글꼴·분석 도구 포함)', async ({ page }) => {
  const external: string[] = [];
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (!['localhost', '127.0.0.1'].includes(u.hostname) && !u.protocol.startsWith('data') && !u.protocol.startsWith('blob')) external.push(r.url());
  });
  await page.goto('./#/');
  await expect(page.locator('.hero h1')).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(external).toEqual([]);
});
