import { expect, test } from '@playwright/test';
import { B, LOCAL, NATIONAL } from './helpers';
import { runRule } from '../src/reform';

test('TC-F09 검색: 단어로 선거구를 찾고 Enter로 이동한다', async ({ page }) => {
  const target = NATIONAL[0].district;
  const word = target.text.split(' ')[0];
  await page.goto('./#/');
  const box = page.getByRole('searchbox', { name: '선거구 검색' });
  await box.fill(word);
  await expect(page.locator('.search-hits a').first()).toBeVisible();
  await box.press('Enter');
  await expect(page).toHaveURL(/#\/d\//);
});

test('TC-F10 검색: 결과가 없으면 안내한다', async ({ page }) => {
  await page.goto('./#/');
  await page.getByRole('searchbox', { name: '선거구 검색' }).fill('존재하지않는질문쀍');
  await expect(page.getByText('이번 주 측정한 질문 중에는 없습니다')).toBeVisible();
});

test('TC-F11 지방선거 지도: 모든 지역 타일이 있고 누르면 그 지역 개표로 간다', async ({ page }) => {
  test.skip(!LOCAL.length, '지방선거 자료 없음');
  await page.goto(`./#/local/${B.locals![0].key}`);
  await expect(page.locator('.ltile')).toHaveCount(LOCAL.length);
  await page.locator('.ltile').first().click();
  await expect(page.locator('.back')).toHaveText('‹ 지방선거 지도');
});

test('TC-F12 개혁 시뮬레이터: 규칙마다 바뀌는 선거구 수가 계산과 같다', async ({ page }) => {
  await page.goto('./#/reform');
  for (const [label, key] of [
    ['1 AI 1표', 'equal'],
    ['순위 비례제', 'proportional'],
    ['결선투표제', 'runoff'],
    ['과반 언급제', 'majority'],
  ] as const) {
    await page.getByRole('button', { name: new RegExp(label) }).click();
    const expected = NATIONAL.filter((r) => runRule(r.district, B.models, key)[0]?.id !== runRule(r.district, B.models, 'current')[0]?.id).length;
    await expect(page.locator('.verdict .big b')).toHaveText(String(expected));
    await expect(page.locator('.changes li')).toHaveCount(expected);
  }
});

test('TC-F13 투표소 성향: AI마다 카드 하나', async ({ page }) => {
  await page.goto('./#/ai');
  await expect(page.locator('.ai-card')).toHaveCount(B.models.length);
});

test('TC-F14 광역: GenRank.com 공식 순위를 그대로 보여 준다', async ({ page }) => {
  const p = B.provinces[0];
  await page.goto(`./#/p/${p.key}`);
  await expect(page.locator('.official li').first().locator('.o-name')).toContainText(p.ranking[0].name);
});
