import { expect, test } from '@playwright/test';
import { SUPABASE_PROJECT_URL, SUPABASE_PUBLISHABLE_KEY } from '../src/online-config';

const supabaseHeaders = {
  apikey: SUPABASE_PUBLISHABLE_KEY,
  Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
};

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('veu-tutorial-v1', '1'));
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  (page as typeof page & { __pageErrors?: string[] }).__pageErrors = errors;
});

async function openGame(page: import('@playwright/test').Page, width: number, height: number) {
  await page.setViewportSize({ width, height });
  await page.goto('/');
  await expect(page.locator('#game canvas')).toBeVisible();
}

test('mobile home renders and fits a 390px viewport', async ({ page }) => {
  await openGame(page, 390, 844);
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
  await openGame(page, 360, 800);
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
  await openGame(page, 390, 844);
  await page.locator('.bottom-nav [data-id="guild"]').click();
  await expect(page.locator('#modal-title')).toHaveText('Guildas e ordens');
  await expect(page.locator('#modal-content')).toContainText('NPC');
  await page.screenshot({ path: 'test-results/screenshots/mobile-guild.png', fullPage: true });
});

test('account panel exposes real email signup and login forms on mobile', async ({ page }) => {
  await openGame(page, 390, 844);
  await page.locator('.bottom-nav [data-id="more"]').click();
  await page.locator('[data-action="menu"][data-id="account"]').click();
  await expect(page.locator('#modal-title')).toHaveText('Conta global');
  await expect(page.locator('#account-email')).toBeVisible();
  await expect(page.locator('#account-display-name')).toBeVisible();
  await expect(page.locator('#account-password')).toBeVisible();
  await expect(page.locator('#modal-content')).toContainText('serviço SMTP próprio');
  await page.screenshot({ path: 'test-results/screenshots/mobile-account-setup.png', fullPage: true });
  await page.locator('[data-action="online-mode"][data-id="signin"]').click();
  await expect(page.locator('#account-email')).toBeVisible();
  await expect(page.locator('#account-display-name')).toHaveCount(0);
  await expect(page.locator('#account-password')).toBeVisible();
});

test('global leaderboard keeps participation optional', async ({ page }) => {
  await openGame(page, 390, 844);
  await page.locator('.bottom-nav [data-id="more"]').click();
  await page.locator('[data-action="menu"][data-id="leaderboard"]').click();
  await expect(page.locator('#modal-title')).toHaveText('Ranking global');
  await expect(page.locator('#modal-content')).toContainText('opcional');
});

test('desktop home does not overflow', async ({ page }) => {
  await openGame(page, 1280, 800);
  await expect(page.locator('#game canvas')).toBeVisible();
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(1281);
  await page.screenshot({ path: 'test-results/screenshots/desktop-home.png', fullPage: true });
});


test('Supabase email authentication is enabled with confirmation required', async ({ request }) => {
  const response = await request.get(`${SUPABASE_PROJECT_URL}/auth/v1/settings`, {
    headers: supabaseHeaders,
  });
  expect(response.status()).toBe(200);
  const settings = await response.json();
  expect(settings.disable_signup).toBe(false);
  expect(settings.mailer_autoconfirm).toBe(false);
});

test('public leaderboard API returns only opt-in profile fields', async ({ request }) => {
  const response = await request.get(
    `${SUPABASE_PROJECT_URL}/rest/v1/player_profiles?select=display_name,leaderboard_visible,level,wave,selected_world,updated_at&leaderboard_visible=eq.true&limit=1`,
    { headers: supabaseHeaders },
  );
  expect(response.status()).toBe(200);
  const rows = await response.json();
  expect(Array.isArray(rows)).toBe(true);
  for (const row of rows) {
    expect(row).not.toHaveProperty('user_id');
    expect(row).not.toHaveProperty('email');
  }
});

test('anonymous API cannot read private ids or cloud saves', async ({ request }) => {
  const privateProfile = await request.get(
    `${SUPABASE_PROJECT_URL}/rest/v1/player_profiles?select=user_id&limit=1`,
    { headers: supabaseHeaders },
  );
  expect(privateProfile.status()).toBeGreaterThanOrEqual(400);
  expect(privateProfile.status()).toBeLessThan(500);

  const privateSave = await request.get(
    `${SUPABASE_PROJECT_URL}/rest/v1/player_saves?select=save_code&limit=1`,
    { headers: supabaseHeaders },
  );
  expect(privateSave.status()).toBeGreaterThanOrEqual(400);
  expect(privateSave.status()).toBeLessThan(500);
});
