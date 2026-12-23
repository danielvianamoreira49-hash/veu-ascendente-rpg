import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('veu-tutorial-v1', '1'));
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  (page as typeof page & { __pageErrors?: string[] }).__pageErrors = errors;
  await page.goto('/');
  await expect(page.locator('#game canvas')).toBeVisible();
});

test('mobile home renders and fits a 390px viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('.bottom-nav button')).toHaveCount(5);
  await page.screenshot({ path: 'test-results/screenshots/mobile-home.png', fullPage: true });
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
  }));
  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport + 1);
  expect((page as typeof page & { __pageErrors?: string[] }).__pageErrors ?? []).toEqual([]);
});

test('mission dashboard tabs work on a narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.locator('.bottom-nav [data-id="missions"]').click();
  await expect(page.locator('#modal-title')).toHaveText('Quadro de expedições');
  await expect(page.locator('[data-action="mission-tab"]')).toHaveCount(5);
  await page.screenshot({ path: 'test-results/screenshots/mobile-daily-missions.png', fullPage: true });
  await page.locator('[data-action="mission-tab"][data-id="weekly"]').click();
  await expect(page.locator('.mission-section-head h2')).toHaveText('Provas da semana');
  await page.screenshot({ path: 'test-results/screenshots/mobile-weekly-missions.png', fullPage: true });
  await page.locator('[data-action="mission-tab"][data-id="story"]').click();
  await expect(page.locator('.story-chapter')).toHaveCount(4);
  await expect(page.locator('.story-chapter').first()).toContainText('O Chamado sob as Raízes');
  const size = await page.locator('.modal-panel').evaluate((el) => ({
    width: (el as HTMLElement).clientWidth, scrollWidth: (el as HTMLElement).scrollWidth,
  }));
  expect(size.scrollWidth).toBeLessThanOrEqual(size.width + 1);
});

test('guild panel remains usable on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('.bottom-nav [data-id="guild"]').click();
  await expect(page.locator('#modal-title')).toHaveText('Guildas e ordens');
  await expect(page.locator('#modal-content')).toContainText('NPC');
  await page.screenshot({ path: 'test-results/screenshots/mobile-guild.png', fullPage: true });
});

test('account panel explains missing online credentials without faking a login', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('.bottom-nav [data-id="more"]').click();
  await page.locator('[data-action="menu"][data-id="account"]').click();
  await expect(page.locator('#modal-title')).toHaveText('Conta global');
  await expect(page.locator('#modal-content')).toContainText('VITE_SUPABASE_URL');
  await page.screenshot({ path: 'test-results/screenshots/mobile-account-setup.png', fullPage: true });
});

test('leaderboard states that participation is optional before backend setup', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('.bottom-nav [data-id="more"]').click();
  await page.locator('[data-action="menu"][data-id="leaderboard"]').click();
  await expect(page.locator('#modal-title')).toHaveText('Ranking global');
  await expect(page.locator('#modal-content')).toContainText('opcional');
});

test('desktop home does not overflow', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(page.locator('#game canvas')).toBeVisible();
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(1281);
  await page.screenshot({ path: 'test-results/screenshots/desktop-home.png', fullPage: true });
});
