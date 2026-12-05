import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCREENS_DIR = path.resolve(__dirname, '../../docs/design/screens');

const MOCK_AUDIT_RESULT = {
  id: 'demo-audit-123',
  normalized_url: 'https://crest.dxora.com/',
  final_url: 'https://crest.dxora.com/',
  domain: 'crest.dxora.com',
  created_at: '2026-12-06T00:00:00Z',
  status: 'complete',
  cached: false,
  score: 72,
  rubric_version: 'v1.0',
  disclaimer:
    'Measures technical and structural AI & search readiness (0–100). Not a prediction of AI rankings or guaranteed citations.',
  checks: [
    {
      id: 'robots_ai_crawlers',
      category: 'AI Crawler Access',
      title: 'AI search crawlers can access your site',
      status: 'pass',
      points: 20,
      max_points: 20,
      severity: 'info',
      evidence: 'robots.txt allows all tracked AI search crawlers.',
      why: 'AI answer engines use dedicated search bots to read and cite live pages.',
      fix_summary: 'Keep AI search bots allowed.',
      is_heuristic: false,
      details: {
        bots: [
          { user_agent: 'OAI-SearchBot', operator: 'OpenAI', role: 'search', allowed: true },
          { user_agent: 'GPTBot', operator: 'OpenAI', role: 'training', allowed: true },
        ],
      },
    },
    {
      id: 'structured_data',
      category: 'Structured Data',
      title: 'Structured data (JSON-LD) identifies your site',
      status: 'fail',
      points: 0,
      max_points: 20,
      severity: 'high',
      evidence: 'No JSON-LD or Microdata structured data found on this page.',
      why: 'JSON-LD gives crawlers machine-readable facts about who you are.',
      fix_summary: 'Add Organization & WebSite JSON-LD.',
      is_heuristic: false,
      details: {},
    },
  ],
  categories: [
    { id: 'robots_ai_crawlers', name: 'AI Crawler Access', status: 'pass', points: 20, max_points: 20 },
    { id: 'raw_html_visibility', name: 'Raw HTML Visibility', status: 'pass', points: 15, max_points: 15 },
    { id: 'structured_data', name: 'Structured Data', status: 'fail', points: 0, max_points: 20 },
    { id: 'answer_readiness', name: 'Answer-Readiness', status: 'warn', points: 7.5, max_points: 15 },
    { id: 'entity_clarity', name: 'Entity Clarity', status: 'pass', points: 15, max_points: 15 },
    { id: 'basics_indexability', name: 'Basics & Indexability', status: 'pass', points: 15, max_points: 15 },
    { id: 'llms_txt', name: 'llms.txt & Speed', status: 'warn', points: 0, max_points: 0 },
    { id: 'pagespeed', name: 'llms.txt & Speed', status: 'not-measured', points: 0, max_points: 0 },
  ],
  site_facts: {
    url: 'https://crest.dxora.com/',
    domain: 'crest.dxora.com',
    brand_name: 'Crest',
    title: 'Crest',
    description: '',
    h1: 'Crest',
  },
  user_facts: {},
  fixes: [
    {
      id: 'fix-structured-data-org',
      check_id: 'structured_data',
      title: 'Add Organization & WebSite JSON-LD schema',
      target_file: 'index.html (<head>)',
      effort: 'S',
      severity: 'high',
      why: 'JSON-LD gives crawlers machine-readable facts about who you are.',
      evidence: 'No JSON-LD found.',
      expected_effect: 'Hypothesis: explicit schema reduces brand ambiguity; does not guarantee citations.',
      snippet: '<script type="application/ld+json">\n{"@type":"Organization","name":"Crest"}\n</script>',
      unified_diff: '--- a/index.html\n+++ b/index.html\n+<script type="application/ld+json">',
      uses_todo_placeholders: false,
    },
  ],
  shipped_fixes: {},
};

test.describe('Citeline Prompt 2 QA: Landing Scan, Result Page, Workspace Audit, Fonts & Accessibility', () => {
  test('zero third-party font requests on public landing page', async ({ page }) => {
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

  test('landing scan happy path, error state, result page, axe & screenshots', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });

    // Mock /api/audit endpoints
    await page.route('**/api/audit', async (route) => {
      const body = route.request().postDataJSON() as { url?: string };
      if (body?.url?.includes('127.0.0.1')) {
        await route.fulfill({
          status: 400,
          contentType: 'application/json',
          body: JSON.stringify({
            detail: { code: 'SSRF_BLOCKED', message: "Access to private or reserved IP '127.0.0.1' is blocked." },
          }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_AUDIT_RESULT),
      });
    });

    await page.route('**/api/audit/demo-audit-123', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_AUDIT_RESULT),
      });
    });

    await page.route('**/api/audit/demo-audit-123/card.png', async (route) => {
      // 1x1 transparent PNG stub for offline Playwright test
      const pngBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
      await route.fulfill({
        status: 200,
        contentType: 'image/png',
        body: Buffer.from(pngBase64, 'base64'),
      });
    });

    await page.goto('/');
    await expect(page.getByText(/Audits don't use your daily AI checks/i).first()).toBeVisible();

    const landingAxe = await new AxeBuilder({ page }).analyze();
    expect(landingAxe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);

    await page.screenshot({ path: path.join(SCREENS_DIR, 'landing-light-desktop.png'), fullPage: true });
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    await page.screenshot({ path: path.join(SCREENS_DIR, 'landing-dark-desktop.png'), fullPage: true });
    await page.evaluate(() => document.documentElement.removeAttribute('data-theme'));

    // Error state test (SSRF block)
    await page.getByLabel(/Website URL to audit/i).fill('http://127.0.0.1/');
    await page.getByRole('button', { name: /Run Free Audit/i }).click();
    await expect(page.getByRole('alert')).toContainText(/blocked/i);

    // Happy path scan -> navigates to /r/demo-audit-123
    await page.getByLabel(/Website URL to audit/i).fill('https://crest.dxora.com');
    await page.getByRole('button', { name: /Run Free Audit/i }).click();
    await expect(page).toHaveURL(/\/r\/demo-audit-123/);
    await expect(page.getByText('72')).toBeVisible();

    // Verify noindex meta tag on /r/:id
    const robotsMeta = await page.locator('meta[name="robots"]').getAttribute('content');
    expect(robotsMeta).toContain('noindex');

    // Toggle Unified Diff inside FixCard
    await page.getByRole('button', { name: /Unified Diff/i }).click();
    await expect(page.getByText(/\+\+\+ b\/index\.html/)).toBeVisible();

    const resultAxe = await new AxeBuilder({ page }).analyze();
    expect(resultAxe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
    await page.screenshot({ path: path.join(SCREENS_DIR, 'result-light-desktop.png'), fullPage: true });

    // Mobile screenshots for Landing & Result
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: path.join(SCREENS_DIR, 'result-light-mobile.png'), fullPage: true });
    await page.goto('/');
    await page.screenshot({ path: path.join(SCREENS_DIR, 'landing-light-mobile.png'), fullPage: true });
  });

  test('protected workspace routes, 5-item navigation, Cmd+K, and in-app Audit screen', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });

    await page.route('**/api/audit/history', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ items: [] }),
      });
    });

    // Protected route redirects to /login
    await page.goto('/overview');
    await expect(page).toHaveURL(/\/login/);

    // Sign in via magic link (local preview session)
    await page.getByPlaceholder('you@yoursite.com').fill('founder@citeline.test');
    await page.getByRole('button', { name: /send magic link/i }).click();
    await expect(page).toHaveURL(/\/overview/);

    // Navigate all 5 nav items
    for (const label of ['Overview', 'Prompts', 'Sources', 'Fix', 'Audit']) {
      await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('link', { name: label }).click();
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    }

    // Verify in-app Audit page & capture screenshot
    await expect(page.getByText(/Audits don't use your daily AI checks/i).first()).toBeVisible();
    const auditAxe = await new AxeBuilder({ page }).analyze();
    expect(auditAxe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
    await page.screenshot({ path: path.join(SCREENS_DIR, 'audit-light-desktop.png'), fullPage: true });

    // Cmd+K / Ctrl+K -> jump to Overview (/overview)
    await page.keyboard.press('Control+k');
    await expect(page.getByPlaceholder(/Jump to screen/i)).toBeVisible();
    await page.keyboard.type('Overview');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/overview$/);

    // Mobile nav check on /overview
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByRole('navigation', { name: 'Mobile navigation' })).toBeVisible();
    await page.screenshot({ path: path.join(SCREENS_DIR, 'overview-light-mobile.png'), fullPage: true });
  });
});
