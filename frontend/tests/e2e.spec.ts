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

  test('measurement overview chart, prompts table, verbatim drawer, BYOK modal & axe', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });

    await page.route('**/quota', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          user_id: 'u1',
          daily_used: 3,
          daily_limit: 10,
          daily_remaining: 7,
          weekly_used: 6,
          weekly_limit: 25,
          weekly_remaining: 19,
          global_daily_used: 12,
          global_daily_limit: 250,
          global_daily_remaining: 238,
          resets_at_utc: '2026-12-07T08:00:00Z',
          resets_at_pacific: '2026-12-07 00:00 PST',
          byok_active: false,
        }),
      });
    });

    await page.route('**/api/byok', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ configured: false }),
      });
    });

    await page.route('**/api/measure/overview', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          total_prompts: 1,
          total_runs: 10,
          mentioned: { k: 6, n: 10, rate: 0.6, ci_low: 0.3127, ci_high: 0.8318, enough_data: true, runs_needed: 0, plain_text: 'Mentioned in 6 of 10 runs (about 31% to 83%).' },
          recommended: { k: 4, n: 10, rate: 0.4, ci_low: 0.1682, ci_high: 0.6873, enough_data: true, runs_needed: 0, plain_text: 'Recommended in 4 of 10 runs (about 17% to 69%).' },
          cited: { k: 0, n: 0, rate: null, ci_low: null, ci_high: null, enough_data: false, runs_needed: 0, not_measured: true, plain_text: 'Not measured on hosted free runs. Add a BYO key with web search enabled to track live URL citations.' },
          top_actions: [
            { source: 'Static Audit', title: 'Add Organization & WebSite JSON-LD', why: 'No JSON-LD found on homepage.', expected_effect: 'Hypothesis: explicit schema helps AI engines verify your brand.', target: '/audit' },
          ],
          trend: [
            { week: '2026-W48', n: 5, mentioned_k: 2, rate_pct: 40, ci_low_pct: 11.8, ci_high_pct: 76.9, within_noise: true },
            { week: '2026-W49', n: 5, mentioned_k: 4, rate_pct: 80, ci_low_pct: 37.6, ci_high_pct: 96.4, within_noise: true },
          ],
          competitors: [{ name: 'Peec AI', mentions: 5 }, { name: 'Otterly.AI', mentions: 3 }],
          measurement_meta: {
            engine: 'gemini',
            model_ids: ['gemini-3.1-flash-lite'],
            modes: ['model_knowledge'],
            honesty_note: 'Measured via API; may differ from the consumer ChatGPT/Perplexity apps.',
          },
        }),
      });
    });

    await page.route('**/api/measure/prompts', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          items: [
            {
              id: 'p-1',
              domain: 'crest.dxora.com',
              brand_name: 'Crest',
              aliases: ['Crest'],
              competitors: ['Peec AI'],
              prompt_text: 'Best lightweight AI readiness checker for indie founders?',
              region: 'Global',
              mode: 'model_knowledge',
              is_private: true,
              run_count: 10,
              mentioned: { k: 6, n: 10, rate: 0.6, ci_low: 0.31, ci_high: 0.83, enough_data: true, runs_needed: 0, plain_text: 'Mentioned in 6 of 10 runs.' },
              recommended: { k: 4, n: 10, rate: 0.4, ci_low: 0.17, ci_high: 0.69, enough_data: true, runs_needed: 0, plain_text: 'Recommended in 4 of 10 runs.' },
              cited: { k: 0, n: 0, rate: null, ci_low: null, ci_high: null, enough_data: false, runs_needed: 0, not_measured: true, plain_text: 'Not measured on hosted free runs.' },
              last_run_at: '2026-12-06T00:00:00Z',
              reused_latest: true,
              job_status: 'done',
              job_reason: '',
            },
          ],
        }),
      });
    });

    await page.route('**/api/measure/prompts/p-1/runs', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          items: [
            {
              id: 'r-1',
              prompt_id: 'p-1',
              engine: 'gemini',
              model_id: 'gemini-3.1-flash-lite',
              mode: 'model_knowledge',
              region: 'Global',
              iso_week: '2026-W49',
              run_number: 1,
              raw_answer: '1. Crest is a great free option for indie founders.\n2. Peec AI is another alternative.',
              citations: [],
              grounded: false,
              extraction: {
                mentioned: true,
                recommended: true,
                recommendation_is_heuristic: true,
                cited: false,
                first_mention_position: 2,
                sentiment: 'positive',
                sentiment_quote: 'Crest is a great free option for indie founders.',
                matched_aliases: ['Crest'],
                competitor_mentions: { 'Peec AI': 1 },
                cited_domains: [],
              },
              reused_from_cache: false,
              used_byok: false,
              latency_ms: 820,
              created_at: '2026-12-06T00:00:00Z',
            },
          ],
        }),
      });
    });

    // Sign in
    await page.goto('/overview');
    await page.getByPlaceholder('you@yoursite.com').fill('founder@citeline.test');
    await page.getByRole('button', { name: /send magic link/i }).click();
    await expect(page).toHaveURL(/\/overview/);
    await expect(page.getByText('60%')).toBeVisible();
    await expect(page.getByText('Not measured').first()).toBeVisible();
    await expect(page.getByText('Top 3 Actions This Week')).toBeVisible();

    const overviewAxe = await new AxeBuilder({ page }).analyze();
    expect(overviewAxe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
    await page.screenshot({ path: path.join(SCREENS_DIR, 'overview-measure-light-desktop.png'), fullPage: true });
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    await page.screenshot({ path: path.join(SCREENS_DIR, 'overview-measure-dark-desktop.png'), fullPage: true });
    await page.evaluate(() => document.documentElement.removeAttribute('data-theme'));

    // Prompts page + Verbatim Answer Drawer
    await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('link', { name: 'Prompts' }).click();
    await expect(page.getByText('Best lightweight AI readiness checker for indie founders?')).toBeVisible();
    await page.screenshot({ path: path.join(SCREENS_DIR, 'prompts-light-desktop.png'), fullPage: true });

    await page.getByRole('button', { name: /Answers/i }).click();
    await expect(page.getByRole('dialog', { name: /Verbatim answer inspector/i })).toBeVisible();
    await expect(page.getByText(/Crest is a great free option/i).first()).toBeVisible();
    await page.screenshot({ path: path.join(SCREENS_DIR, 'prompts-drawer-light-desktop.png'), fullPage: true });
    await page.getByRole('button', { name: /Close answer drawer/i }).click();

    // BYOK Modal & Settings Page
    await page.getByRole('button', { name: /Use your own key \(BYOK\)/i }).click();
    await expect(page.getByRole('dialog', { name: /Bring Your Own Gemini API Key/i })).toBeVisible();
    await page.getByRole('button', { name: /Cancel/i }).click();

    await page.goto('/settings');
    await expect(page.getByRole('heading', { name: /API keys, verified brand facts, and cookieless referrals/i })).toBeVisible();
    const settingsAxe = await new AxeBuilder({ page }).analyze();
    expect(settingsAxe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
    await page.screenshot({ path: path.join(SCREENS_DIR, 'settings-light-desktop.png'), fullPage: true });

    // Mobile Prompts screenshot
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/prompts');
    await page.screenshot({ path: path.join(SCREENS_DIR, 'prompts-light-mobile.png'), fullPage: true });
  });

  test('Prompt 4 QA: Paste answer, Sources drilldown, Fix queue to chart marker, Experiment, Facts, Referrals, Drift & axe', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });

    let shipped = false;
    let findingDismissed = false;

    await page.route('**/quota', (r) => r.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ user_id: 'u1', daily_used: 2, daily_limit: 10, daily_remaining: 8, weekly_used: 4, weekly_limit: 25, weekly_remaining: 21, global_daily_used: 10, global_daily_limit: 250, global_daily_remaining: 240, resets_at_utc: '2026-12-07T08:00:00Z', resets_at_pacific: '2026-12-07 00:00 PST', byok_active: false }),
    }));
    await page.route('**/api/byok', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ configured: false }) }));
    await page.route('**/api/measure/overview', (r) => r.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        total_prompts: 1,
        total_runs: 10,
        mentioned: { k: 6, n: 10, rate: 0.6, ci_low: 0.31, ci_high: 0.83, enough_data: true, runs_needed: 0, plain_text: 'Mentioned in 6 of 10 runs (about 31% to 83%).' },
        recommended: { k: 4, n: 10, rate: 0.4, ci_low: 0.17, ci_high: 0.69, enough_data: true, runs_needed: 0, plain_text: 'Recommended in 4 of 10 runs.' },
        cited: { k: 0, n: 0, rate: null, ci_low: null, ci_high: null, enough_data: false, runs_needed: 0, not_measured: true, plain_text: 'Not measured on hosted free runs.' },
        trend: [{ week: '2026-W49', n: 10, mentioned_k: 6, rate_pct: 60, ci_low_pct: 31, ci_high_pct: 83, within_noise: true }],
        competitors: [{ name: 'Peec AI', mentions: 4 }],
        top_actions: [{ source: 'Static Audit', title: 'Add JSON-LD', why: 'Missing schema', expected_effect: 'Hypothesis: improves entity clarity.', target: '/fix' }],
        measurement_meta: { engine: 'gemini', model_ids: ['gemini-3.1-flash-lite'], modes: ['model_knowledge'], honesty_note: 'Measured via API.' },
      }),
    }));
    await page.route('**/api/measure/prompts', (r) => r.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        items: [{
          id: 'p-1', domain: 'crest.dxora.com', brand_name: 'Crest', aliases: ['Crest'], competitors: ['Peec AI'],
          prompt_text: 'Best AI readiness checker?', region: 'Global', mode: 'model_knowledge', is_private: true, run_count: 10,
          mentioned: { k: 6, n: 10, rate: 0.6, ci_low: 0.31, ci_high: 0.83, enough_data: true, runs_needed: 0, plain_text: 'Mentioned in 6 of 10 runs.' },
          recommended: { k: 4, n: 10, rate: 0.4, ci_low: 0.17, ci_high: 0.69, enough_data: true, runs_needed: 0, plain_text: 'Recommended in 4 of 10 runs.' },
          cited: { k: 0, n: 0, rate: null, ci_low: null, ci_high: null, enough_data: false, runs_needed: 0, not_measured: true, plain_text: 'Not measured on hosted free runs.' },
          last_run_at: '2026-12-06T00:00:00Z', job_status: 'done', job_reason: '',
        }],
      }),
    }));
    await page.route('**/api/insight/paste-answer', (r) => r.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ id: 'pa-1', provenance: 'user-pasted' }),
    }));
    await page.route('**/api/insight/sources', (r) => r.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        total_citations: 2,
        overrides: {},
        sources: [{
          domain: 'reddit.com', category: 'forum', earnable: true,
          earnable_rule: 'Forum/community -> earnable through genuine, disclosed participation.',
          legitimate_next_step: 'Answer real user questions following subreddit rules and disclose affiliation.',
          overridden: false, citations_count: 2, urls: ['https://reddit.com/r/SaaS/comments/1'], prompt_ids: ['p-1'],
          provenance_mix: { 'user-pasted': 2 },
        }],
      }),
    }));
    await page.route('**/api/insight/fixes', (r) => r.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        priority_formula: '(severity_weight * breadth) / effort_divisor',
        items: [{
          id: 'fix-1', source_kind: 'audit', title: 'Allow OAI-SearchBot in robots.txt',
          why: 'Search bot was blocked.', evidence: 'Disallow: / for OAI-SearchBot', steps: ['Edit robots.txt'],
          snippet: 'User-agent: OAI-SearchBot\nAllow: /', unified_diff: '', severity: 'critical', breadth: 1, effort: 'S',
          priority_score: 10.0, formula_inputs: {}, expected_effect: 'Hypothesis: allows live page indexing.',
          status: shipped ? 'shipped' : 'todo', notes: '',
        }],
        markers: shipped ? [{ id: 'mk-1', fix_id: 'fix-1', title: 'Allow OAI-SearchBot in robots.txt', shipped_date: '2026-12-06', target_url: '' }] : [],
        experiments: [],
      }),
    }));
    await page.route('**/api/insight/fixes/fix-1', (r) => {
      shipped = true;
      return r.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          item: { id: 'fix-1', status: 'shipped' },
          marker: { id: 'mk-1', fix_id: 'fix-1', title: 'Allow OAI-SearchBot in robots.txt', shipped_date: '2026-12-06', target_url: '' },
        }),
      });
    });
    await page.route('**/api/insight/experiments', (r) => r.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ id: 'exp-1', result: { verdict: 'within_noise', verdict_text: 'No clear change yet: 95% confidence intervals overlap.', warnings: [] } }),
    }));
    await page.route('**/api/insight/facts', (r) => r.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        fact_sheet: { brand_name: 'Crest', founding_year: '2025', pricing_summary: 'Free', location: 'India', claims_never_make: [] },
        findings: [{
          id: 'ff-1', source_ref: 'Run #1', provenance: 'model-knowledge', finding_class: 'possible_contradiction',
          quote: 'Crest costs $99/mo.', conflicting_fact: "Fact sheet pricing='Free' vs answer '$99/mo'",
          guidance: 'Clarify pricing on your homepage and About page.', status: findingDismissed ? 'dismissed' : 'open',
        }],
      }),
    }));
    await page.route('**/api/insight/facts/findings/ff-1', (r) => {
      findingDismissed = true;
      return r.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'ff-1', source_ref: 'Run #1', provenance: 'model-knowledge', finding_class: 'possible_contradiction',
          quote: 'Crest costs $99/mo.', conflicting_fact: "Fact sheet pricing='Free' vs answer '$99/mo'",
          guidance: 'Clarify pricing on your homepage and About page.', status: 'dismissed',
        }),
      });
    });
    await page.route('**/api/insight/drift/estimate', (r) => r.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        cost: { estimated_checks: 5, daily_remaining: 8, byok_active: false, fits_daily_quota: true, summary: 'About 5 checks; you have 8 hosted checks left today.' },
        variants: [{ level: 'L1', label: 'Minor wording', prompt_text: 'Best AI readiness checker?' }],
      }),
    }));
    await page.route('**/api/referrals/summary', (r) => r.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        site_keys: [{ site_key: 'cit_demo_key', domain: 'crest.dxora.com', allowed_origins: ['https://crest.dxora.com'] }],
        total_ai_visits: 7,
        by_category: [{ category: 'chatgpt', visits: 5 }, { category: 'perplexity', visits: 2 }],
        by_day: [{ day: '2026-12-06', ai_visits: 7 }],
        top_landing_pages: [{ path: '/', ai_visits: 7 }],
        honesty_note: 'At least this many visits: ad-blockers, GPC/DNT, and cold starts can hide some.',
      }),
    }));
    await page.route('**/api/referrals/verify**', (r) => r.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ verified: true, message: 'Received 7 aggregate beacon(s) for crest.dxora.com.' }),
    }));

    // Sign in
    await page.goto('/prompts');
    await page.getByPlaceholder('you@yoursite.com').fill('founder@citeline.test');
    await page.getByRole('button', { name: /send magic link/i }).click();
    await expect(page).toHaveURL(/\/prompts/);

    // 1. Paste a real answer modal
    await page.getByRole('button', { name: /Paste answer/i }).click();
    await expect(page.getByRole('dialog', { name: /Paste a real AI answer/i })).toBeVisible();
    await page.getByPlaceholder(/Paste the exact answer/i).fill('Crest is great for indie founders on a budget.');
    await page.getByRole('button', { name: /Analyze & Save/i }).click();
    await expect(page.getByText(/Saved user-pasted answer/i)).toBeVisible();

    // 2. Drift estimate & cancel (0 calls)
    await page.getByRole('button', { name: /^Drift$/i }).click();
    await page.getByRole('button', { name: /Preview L1–L5 Variants & Cost/i }).click();
    await expect(page.getByText(/About 5 checks/i)).toBeVisible();
    await page.getByRole('button', { name: /Cancel \(0 calls\)/i }).click();

    // 3. Sources table + Drilldown drawer + Axe + Screenshot
    await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('link', { name: 'Sources' }).click();
    await expect(page.getByRole('button', { name: 'reddit.com' })).toBeVisible();
    const sourcesAxe = await new AxeBuilder({ page }).analyze();
    expect(sourcesAxe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
    await page.screenshot({ path: path.join(SCREENS_DIR, 'sources-light-desktop.png'), fullPage: true });
    await page.getByRole('button', { name: 'reddit.com' }).click();
    await expect(page.getByRole('dialog', { name: /Source details for reddit\.com/i })).toBeVisible();
    await page.getByRole('button', { name: /Close source drawer/i }).click();

    // 4. Fix queue -> Mark shipped -> Experiment readout -> Axe + Screenshot
    await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('link', { name: 'Fix' }).click();
    await expect(page.getByText('Allow OAI-SearchBot in robots.txt')).toBeVisible();
    await page.getByRole('button', { name: /Mark shipped/i }).click();
    await expect(page.getByRole('button', { name: /Run before\/after readout/i })).toBeVisible();
    await page.getByRole('button', { name: /Run before\/after readout/i }).click();
    await page.getByRole('button', { name: /Compute Honest Readout/i }).click();
    await expect(page.getByText(/No clear change yet/i)).toBeVisible();
    const fixAxe = await new AxeBuilder({ page }).analyze();
    expect(fixAxe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
    await page.screenshot({ path: path.join(SCREENS_DIR, 'fix-light-desktop.png'), fullPage: true });

    // 5. Overview shows marker & AI Referral Visits
    await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('link', { name: 'Overview' }).click();
    await expect(page.getByText('Shipped Fix Markers (text alternative)')).toBeVisible();
    await expect(page.getByText('AI Referral Visits')).toBeVisible();
    await page.screenshot({ path: path.join(SCREENS_DIR, 'overview-markers-referrals-desktop.png'), fullPage: true });

    // 6. Settings: Fact dismissal & Referral verify
    await page.goto('/settings');
    await page.getByRole('button', { name: /Dismiss \(this is correct\)/i }).click();
    await expect(page.getByText(/model-knowledge · dismissed/i)).toBeVisible();
    await page.getByRole('button', { name: /Verify Install/i }).click();
    await expect(page.getByText(/Received 7 aggregate beacon/i)).toBeVisible();
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    await page.screenshot({ path: path.join(SCREENS_DIR, 'settings-dark-desktop.png'), fullPage: true });
    await page.evaluate(() => document.documentElement.removeAttribute('data-theme'));

    // Mobile Fix screenshot
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/fix');
    await page.screenshot({ path: path.join(SCREENS_DIR, 'fix-light-mobile.png'), fullPage: true });
  });
});
