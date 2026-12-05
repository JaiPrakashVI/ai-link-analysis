import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCREENS_DIR = path.resolve(__dirname, '../../docs/design/screens');

test.describe('Citeline Foundation QA: Auth, Onboarding, Navigation, Fonts & Accessibility', () => {
  test('zero third-party font requests on Overview', async ({ page }) => {
    const externalFontRequests: string[] = [];
    page.on('request', (req) => {
      const url = req.url();
      if (req.resourceType() === 'font' || url.includes('fonts.googleapis.com') || url.includes('fonts.gstatic.com')) {
        if (!url.startsWith('http://127.0.0.1:4173') && !url.startsWith('http://localhost:4173')) {
          externalFontRequests.push(url);
        }
      }
    });

    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(externalFontRequests).toEqual([]);
  });

  test('sign-in, 3-step onboarding, 5-item navigation, Cmd+K keyboard flow, axe & screenshots', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });

    // 1. Protected route redirects to /login
    await page.goto('/prompts');
    await expect(page).toHaveURL(/\/login/);

    // Axe check on /login
    const loginAxe = await new AxeBuilder({ page }).analyze();
    expect(loginAxe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);

    // 2. Sign in via magic link (local preview session)
    await page.getByPlaceholder('you@yoursite.com').fill('founder@citeline.test');
    await page.getByRole('button', { name: /send magic link/i }).click();
    await expect(page).toHaveURL(/\/prompts/);

    // 3. Navigate all 5 nav items (<= 2 clicks each)
    for (const label of ['Overview', 'Prompts', 'Sources', 'Fix', 'Audit']) {
      await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('link', { name: label }).click();
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    }

    // 4. Keyboard-only Cmd+K / Ctrl+K command palette -> jump to Overview
    await page.keyboard.press('Control+k');
    await expect(page.getByPlaceholder(/Jump to screen/i)).toBeVisible();
    await page.keyboard.type('Overview');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/$/);

    // Light desktop screenshot of Overview
    await page.screenshot({ path: path.join(SCREENS_DIR, 'overview-light-desktop.png'), fullPage: true });

    // Dark mode screenshot of Overview (apply data-theme="dark")
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    await page.screenshot({ path: path.join(SCREENS_DIR, 'overview-dark-desktop.png'), fullPage: true });
    await page.evaluate(() => document.documentElement.removeAttribute('data-theme'));

    // Axe check on Overview
    const overviewAxe = await new AxeBuilder({ page }).analyze();
    expect(overviewAxe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);

    // 5. 3-step Onboarding flow
    await page.goto('/onboarding');
    await expect(page.getByText('STEP 1 OF 3')).toBeVisible();
    await page.getByRole('button', { name: /continue/i }).click();
    await expect(page.getByText('STEP 2 OF 3')).toBeVisible();
    await page.getByRole('button', { name: /continue/i }).click();
    await expect(page.getByText('STEP 3 OF 3')).toBeVisible();
    await page.getByRole('button', { name: /finish/i }).click();
    await expect(page).toHaveURL(/\/$/);

    // 6. Styleguide axe + screenshot
    await page.goto('/styleguide');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const styleguideAxe = await new AxeBuilder({ page }).analyze();
    expect(styleguideAxe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
    await page.screenshot({ path: path.join(SCREENS_DIR, 'styleguide-light-desktop.png'), fullPage: true });

    // 7. Mobile viewport screenshot (390x844)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.getByRole('navigation', { name: 'Mobile navigation' })).toBeVisible();
    await page.screenshot({ path: path.join(SCREENS_DIR, 'overview-light-mobile.png'), fullPage: true });
  });
});
