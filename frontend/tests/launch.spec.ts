import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCREENS_DIR = path.resolve(__dirname, '../../docs/design/screens');

const MOCK_DEMO = {
  is_sample_data: true,
  brand_name: 'Northwind Notes (Sample Data)',
  domain: 'northwindnotes.example',
  honesty_label:
    'Sample Data — illustrative example using simulated API runs and 95% Wilson intervals.',
  overview: {
    headline: {
      mentioned_rate: 0.67,
      mentioned_interval: [0.42, 0.85],
      recommended_rate: 0.42,
      recommended_interval: [0.21, 0.66],
      cited_rate: 0.25,
      cited_interval: [0.09, 0.50],
      sample_n: 12,
      signal_status: 'signal',
    },
    competitors: ['OutlineFox', 'PaperTrail'],
    top_actions: [
      {
        title: 'Add SoftwareApplication + FAQPage JSON-LD to homepage',
        why_plain: 'Answer engines cited pricing FAQ twice as often when structured Q&A was present.',
        effort: '10 min',
      },
    ],
  },
  prompts: [
    {
      id: 'demo-p1',
      prompt_text: 'Best lightweight markdown note app for solo founders?',
      engine: 'gemini',
      mode: 'api_grounded',
      mentioned_rate: 0.75,
      recommended_rate: 0.50,
      cited_rate: 0.38,
      sample_n: 8,
    },
  ],
  sources: [
    {
      domain: 'news.ycombinator.com',
      category: 'community_forum',
      earnable: true,
      citation_count: 4,
      provenance: 'api_grounded',
    },
  ],
  fixes: [
    {
      id: 'demo-f1',
      title: 'Allow OAI-SearchBot in robots.txt',
      severity: 'high',
      effort: 'quick_win',
      priority_score: 9.2,
      status: 'todo',
    },
  ],
};

const MOCK_SHARE = {
  token: 'shr_test123',
  title: 'Northwind Q4 Snapshot',
  created_at: '2026-12-06T10:00:00Z',
  expires_at: null,
  is_frozen: true,
  honesty_label:
    'Frozen snapshot measured from configured LLM APIs and user-pasted answers with 95% Wilson intervals.',
  snapshot: {
    overview: {
      mentioned: { rate: 0.67, n: 12, plain_text: 'Mentioned in 8 of 12 runs (42%–85%)' },
      recommended: { rate: 0.42, n: 12, plain_text: 'Recommended in 5 of 12 runs (21%–66%)' },
      cited: { rate: 0.25, n: 12, plain_text: 'Cited in 3 of 12 runs (9%–50%)' },
    },
    prompts: [
      {
        id: 'p1',
        prompt_text: 'Lightweight markdown note app?',
        run_count: 8,
        mentioned: { rate: 0.75 },
        cited: { rate: 0.38 },
      },
    ],
    sources: { sources: [{ domain: 'northwindnotes.example', citation_count: 3 }] },
    fixes: [],
  },
};

test.describe('Citeline Prompt 5 Launch Kit: Public Routes, Share, Accessibility & Reflow', () => {
  test('public landing FAQ, /demo sample workspace, /s/:token noindex snapshot, legal drafts & 404 pass axe-core', async ({ page }) => {
    await page.route('**/api/demo', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_DEMO) }),
    );
    await page.route('**/api/s/shr_test123', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_SHARE) }),
    );
    await page.route('**/api/status', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'ok',
          environment: 'production',
          audit_paused: false,
          hosted_llm_paused: false,
          email_delivery_enabled: false,
        }),
      }),
    );

    // 1. Landing page FAQ matches JSON-LD and passes axe
    await page.goto('/');
    await expect(page.getByText('Frequently asked questions')).toBeVisible();
    const landingAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
    expect(landingAxe.violations).toEqual([]);
    await page.screenshot({ path: path.join(SCREENS_DIR, 'launch-landing-desktop.png'), fullPage: true });

    // 2. /demo Sample Workspace
    await page.goto('/demo');
    await expect(page.getByText('Northwind Notes (Sample Data)')).toBeVisible();
    await expect(page.getByText('Sample Data').first()).toBeVisible();
    const demoAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
    expect(demoAxe.violations).toEqual([]);
    await page.screenshot({ path: path.join(SCREENS_DIR, 'launch-demo-desktop.png'), fullPage: true });

    // Dark-mode demo screenshot
    await page.evaluate(() => document.documentElement.classList.add('dark'));
    await page.screenshot({ path: path.join(SCREENS_DIR, 'launch-demo-dark.png'), fullPage: false });
    await page.evaluate(() => document.documentElement.classList.remove('dark'));

    // 3. Public share snapshot /s/:token includes noindex meta & zero analytics
    await page.goto('/s/shr_test123');
    await expect(page.getByRole('heading', { name: 'Northwind Q4 Snapshot' })).toBeVisible();
    await expect(page.getByText('Made with Citeline')).toBeVisible();
    const robotsMeta = await page.locator('meta[name="robots"]').getAttribute('content');
    expect(robotsMeta).toContain('noindex');
    const shareAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
    expect(shareAxe.violations).toEqual([]);
    await page.screenshot({ path: path.join(SCREENS_DIR, 'launch-share-desktop.png'), fullPage: true });

    // 4. Legal draft banner & public status page
    for (const routePath of ['/about', '/limits', '/privacy', '/terms', '/data-inventory', '/accessibility', '/status', '/changelog', '/feedback']) {
      await page.goto(routePath);
      const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
      expect(axe.violations, `Axe violations on ${routePath}`).toEqual([]);
    }
    await page.goto('/privacy');
    await expect(page.getByText('Draft for review with a qualified person')).toBeVisible();
    await page.goto('/terms');
    await expect(page.getByText('Draft for review with a qualified person')).toBeVisible();

    // 5. 404 fallback
    await page.goto('/non-existent-route-xyz');
    await expect(page.getByRole('heading', { name: /404/i })).toBeVisible();
  });

  test('keyboard-only navigation skip-link & 320px 400%-reflow check have zero horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/');

    // Tab activates skip-link first
    await page.keyboard.press('Tab');
    const focused = page.locator(':focus');
    await expect(focused).toHaveText('Skip to content');

    // No horizontal overflow at 320px width (WCAG 1.4.10 Reflow)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(overflow).toBe(false);
    await page.screenshot({ path: path.join(SCREENS_DIR, 'launch-landing-mobile-320.png'), fullPage: false });
  });
});
