import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { B, SAMPLE, gotoDistrict, showResult } from './helpers';

// 등장 애니메이션 도중의 중간 색으로 오판하지 않게 움직임 줄이기 설정으로 검사
test.use({ reducedMotion: 'reduce' });

// TC-N02 자동 접근성 검사(axe, WCAG 2.1 AA): 심각·치명 위반 0건
for (const url of ['./#/', `./#/d/${SAMPLE.district.slug}`, `./#/local/${B.locals?.[0]?.key ?? ''}`, './#/reform', './#/ai', './#/b', './#/b/BBQ']) {
  test(`axe 위반 없음: ${url}`, async ({ page }) => {
    await page.goto(url);
    await expect(page.locator('main h1, main .district-title').first()).toBeVisible();
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).exclude('.ticker').analyze();
    const bad = r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(bad.map((v) => `${v.id}: ${v.nodes.length}곳 ${v.nodes[0]?.target}`)).toEqual([]);
  });
}

test('TC-N03 키보드: 첫 Tab은 본문 바로가기', async ({ page }, info) => {
  test.skip(info.project.name === 'mobile', '키보드 시나리오는 데스크톱');
  await page.goto('./#/');
  await expect(page.locator('.hero h1')).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: '본문으로 건너뛰기' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
});

test('TC-N04 키보드: 투표소 창 안에서만 초점이 돈다', async ({ page }, info) => {
  test.skip(info.project.name === 'mobile', '키보드 시나리오는 데스크톱');
  await gotoDistrict(page);
  await showResult(page);
  await page.locator('.station.opened').first().focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog');
  await expect(dialog.locator('.answer')).toBeVisible();
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press('Tab');
    expect(await dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  }
});

test('TC-N05 개표 진행을 화면 낭독기에 알린다', async ({ page }) => {
  await gotoDistrict(page);
  await page.getByRole('button', { name: '▶ 개표 시작' }).click();
  await expect(page.locator('[aria-live=polite].sr-only')).toContainText('개표', { timeout: 10_000 });
  await page.getByRole('button', { name: '결과 바로 보기' }).click();
  await expect(page.locator('[aria-live=polite].sr-only')).toContainText('당선 확정');
});
