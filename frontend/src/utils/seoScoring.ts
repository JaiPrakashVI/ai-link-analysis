import type { LinkAnalysisResponse, TechnicalSeoAudit } from '../types';

export type IssueSeverity = 'critical' | 'warning' | 'passed';

export interface SeoDiagnosticItem {
  id: string;
  category: 'Metadata' | 'Structure' | 'Accessibility' | 'Social & Schema' | 'Crawlability';
  severity: IssueSeverity;
  title: string;
  currentValue: string;
  impact: string;
  recommendation: string;
}

export interface SeoHealthReport {
  score: number;
  grade: 'Excellent' | 'Good' | 'Needs Work' | 'Critical';
  criticalCount: number;
  warningCount: number;
  passedCount: number;
  diagnostics: SeoDiagnosticItem[];
}

export function computeSeoHealthReport(audit: TechnicalSeoAudit): SeoHealthReport {
  const diagnostics: SeoDiagnosticItem[] = [];
  let score = 100;

  // 1. Document Title Check
  if (!audit.title || audit.title_char_count === 0) {
    score -= 18;
    diagnostics.push({
      id: 'title-missing',
      category: 'Metadata',
      severity: 'critical',
      title: 'Missing <title> tag',
      currentValue: '0 characters',
      impact: 'Search engines have no primary headline to display in SERPs, severely hurting rankings and CTR.',
      recommendation: 'Add a unique, keyword-rich <title> tag between 50 and 60 characters.',
    });
  } else if (audit.title_char_count < 30 || audit.title_char_count > 65) {
    score -= 8;
    diagnostics.push({
      id: 'title-length',
      category: 'Metadata',
      severity: 'warning',
      title: audit.title_char_count < 30 ? 'Title tag is too short' : 'Title tag exceeds optimal SERP width',
      currentValue: `${audit.title_char_count} characters`,
      impact:
        audit.title_char_count < 30
          ? 'Short titles miss valuable keyword and brand positioning opportunities.'
          : 'Google typically truncates titles beyond ~60 characters (600px), cutting off key messaging.',
      recommendation: 'Refine the <title> tag to 50–60 characters with the primary keyword near the front.',
    });
  } else {
    diagnostics.push({
      id: 'title-ok',
      category: 'Metadata',
      severity: 'passed',
      title: 'Title tag length is well-calibrated',
      currentValue: `${audit.title_char_count} characters`,
      impact: 'Fits cleanly inside desktop and mobile Google search result snippets.',
      recommendation: 'Maintain current length and verify primary keyword placement.',
    });
  }

  // 2. Meta Description Check
  if (!audit.meta_description || audit.meta_description_char_count === 0) {
    score -= 14;
    diagnostics.push({
      id: 'meta-missing',
      category: 'Metadata',
      severity: 'critical',
      title: 'Missing meta description',
      currentValue: '0 characters',
      impact: 'Search engines will auto-generate snippets from arbitrary page text, lowering click-through rates.',
      recommendation: 'Write a compelling 140–160 character meta description summarizing the core value proposition.',
    });
  } else if (audit.meta_description_char_count < 110 || audit.meta_description_char_count > 165) {
    score -= 6;
    diagnostics.push({
      id: 'meta-length',
      category: 'Metadata',
      severity: 'warning',
      title:
        audit.meta_description_char_count < 110
          ? 'Meta description is under-utilized'
          : 'Meta description risks SERP truncation',
      currentValue: `${audit.meta_description_char_count} characters`,
      impact: 'Sub-optimal snippet length reduces persuasive copy space or gets cut off mid-sentence.',
      recommendation: 'Adjust meta description length to 140–160 characters with a clear call to action.',
    });
  } else {
    diagnostics.push({
      id: 'meta-ok',
      category: 'Metadata',
      severity: 'passed',
      title: 'Meta description is optimal length',
      currentValue: `${audit.meta_description_char_count} characters`,
      impact: 'Maximizes SERP real estate without truncation.',
      recommendation: 'Keep description aligned with page intent.',
    });
  }

  // 3. H1 Heading Architecture
  if (audit.h1_count === 0) {
    score -= 15;
    diagnostics.push({
      id: 'h1-missing',
      category: 'Structure',
      severity: 'critical',
      title: 'No <h1> heading detected',
      currentValue: '0 H1 tags',
      impact: 'Both search crawlers and screen readers rely on a primary H1 to identify the main topic of the page.',
      recommendation: 'Add exactly one descriptive <h1> tag at the top of the main content hierarchy.',
    });
  } else if (audit.h1_count > 1) {
    score -= 7;
    diagnostics.push({
      id: 'h1-multiple',
      category: 'Structure',
      severity: 'warning',
      title: 'Multiple <h1> tags detected',
      currentValue: `${audit.h1_count} H1 tags`,
      impact: 'Multiple H1 headings dilute primary topical focus and can confuse accessibility outline parsers.',
      recommendation: 'Keep a single primary <h1> for the hero headline and demote secondary section headers to <h2>.',
    });
  } else {
    diagnostics.push({
      id: 'h1-ok',
      category: 'Structure',
      severity: 'passed',
      title: 'Single primary <h1> tag present',
      currentValue: '1 H1 tag',
      impact: 'Establishes a clear, unambiguous primary topic signal.',
      recommendation: 'Ensure the H1 includes your primary target keyword.',
    });
  }

  // 4. Sub-heading Hierarchy (H2/H3)
  if (audit.h2_count === 0) {
    score -= 5;
    diagnostics.push({
      id: 'h2-missing',
      category: 'Structure',
      severity: 'warning',
      title: 'No <h2> subheadings found',
      currentValue: `${audit.h2_count} H2 / ${audit.h3_count} H3`,
      impact: 'Flat content without H2 subheadings reduces scannability and semantic sectioning for AI/RAG crawlers.',
      recommendation: 'Break content into logical sections using descriptive <h2> and <h3> tags.',
    });
  } else {
    diagnostics.push({
      id: 'h2-ok',
      category: 'Structure',
      severity: 'passed',
      title: 'Structured subheading hierarchy',
      currentValue: `${audit.h2_count} H2 / ${audit.h3_count} H3`,
      impact: 'Helps search engines and LLMs segment page topics cleanly.',
      recommendation: 'Continue using semantic H2/H3 nesting without skipping heading levels.',
    });
  }

  // 5. Image Alt Attributes
  if (audit.total_images > 0 && audit.images_missing_alt > 0) {
    const missingRatio = audit.images_missing_alt / audit.total_images;
    const isCritical = missingRatio > 0.35 || audit.images_missing_alt >= 5;
    score -= isCritical ? 12 : 6;
    diagnostics.push({
      id: 'img-alt-missing',
      category: 'Accessibility',
      severity: isCritical ? 'critical' : 'warning',
      title: `${audit.images_missing_alt} image${audit.images_missing_alt > 1 ? 's' : ''} missing alt attributes`,
      currentValue: `${audit.images_with_alt}/${audit.total_images} covered`,
      impact: 'Hurts WCAG screen-reader accessibility and prevents Google Images from indexing visual assets.',
      recommendation: 'Add concise, descriptive alt text to every informative <img> (use alt="" only for decorative icons).',
    });
  } else if (audit.total_images > 0) {
    diagnostics.push({
      id: 'img-alt-ok',
      category: 'Accessibility',
      severity: 'passed',
      title: '100% image alt-text coverage',
      currentValue: `${audit.images_with_alt}/${audit.total_images} covered`,
      impact: 'Meets accessibility best practices and supports image search indexing.',
      recommendation: 'Keep alt attributes descriptive as new media is added.',
    });
  }

  // 6. Canonical Tag
  if (!audit.canonical_url) {
    score -= 8;
    diagnostics.push({
      id: 'canonical-missing',
      category: 'Crawlability',
      severity: 'warning',
      title: 'No canonical URL tag declared',
      currentValue: 'Missing <link rel="canonical">',
      impact: 'Query parameters or trailing slash variants can cause duplicate content indexing issues.',
      recommendation: 'Add a self-referencing <link rel="canonical" href="..."> tag in the <head>.',
    });
  } else {
    diagnostics.push({
      id: 'canonical-ok',
      category: 'Crawlability',
      severity: 'passed',
      title: 'Canonical URL is properly declared',
      currentValue: audit.canonical_url,
      impact: 'Consolidates link equity and prevents duplicate URL indexing.',
      recommendation: 'Ensure the canonical URL matches your preferred HTTPS domain.',
    });
  }

  // 7. Schema.org Structured Data
  if (!audit.has_schema_markup || audit.schema_types_detected.length === 0) {
    score -= 10;
    diagnostics.push({
      id: 'schema-missing',
      category: 'Social & Schema',
      severity: 'warning',
      title: 'No JSON-LD Schema.org markup detected',
      currentValue: '0 schema types',
      impact: 'Reduces eligibility for Google rich results and weakens entity grounding in AI search engines (GEO/AEO).',
      recommendation: 'Embed JSON-LD structured data (Organization, WebSite, Product, or FAQPage).',
    });
  } else {
    diagnostics.push({
      id: 'schema-ok',
      category: 'Social & Schema',
      severity: 'passed',
      title: 'JSON-LD structured data active',
      currentValue: `${audit.schema_types_detected.length} types (${audit.schema_types_detected.slice(0, 3).join(', ')})`,
      impact: 'Strengthens entity recognition across search engines and conversational AI.',
      recommendation: 'Validate schema periodically with Google Rich Results Test.',
    });
  }

  // 8. OpenGraph Social Tags
  if (!audit.has_og_tags) {
    score -= 7;
    diagnostics.push({
      id: 'og-missing',
      category: 'Social & Schema',
      severity: 'warning',
      title: 'Missing OpenGraph social metadata',
      currentValue: 'No og:* tags',
      impact: 'Links shared on LinkedIn, X, Slack, or Facebook will render plain unformatted text.',
      recommendation: 'Define og:title, og:description, og:image (1200x630), and og:url.',
    });
  } else if (!audit.og_tags['og:image']) {
    score -= 4;
    diagnostics.push({
      id: 'og-image-missing',
      category: 'Social & Schema',
      severity: 'warning',
      title: 'OpenGraph tags missing og:image',
      currentValue: 'og:image absent',
      impact: 'Social shares lose visual preview cards, significantly lowering social click-through rates.',
      recommendation: 'Add a high-resolution og:image (1200x630px) meta tag.',
    });
  } else {
    diagnostics.push({
      id: 'og-ok',
      category: 'Social & Schema',
      severity: 'passed',
      title: 'OpenGraph social card configured',
      currentValue: 'Title, description & image present',
      impact: 'Produces rich preview cards when shared across social and messaging apps.',
      recommendation: 'Verify preview image aspect ratio stays 1.91:1.',
    });
  }

  // 9. Content Depth
  if (audit.content_char_count < 600) {
    score -= 8;
    diagnostics.push({
      id: 'content-thin',
      category: 'Crawlability',
      severity: 'warning',
      title: 'Low extractable semantic text',
      currentValue: `${audit.content_char_count.toLocaleString()} chars`,
      impact: 'Thin or JS-only pages give crawlers and AI models very little context to rank or cite your brand.',
      recommendation: 'Ensure key copy is server-rendered in HTML and expand explanatory product/service text.',
    });
  } else {
    diagnostics.push({
      id: 'content-ok',
      category: 'Crawlability',
      severity: 'passed',
      title: 'Healthy extractable content volume',
      currentValue: `${audit.content_char_count.toLocaleString()} chars`,
      impact: 'Provides rich semantic context for search indexing and LLM retrieval.',
      recommendation: 'Keep core value propositions in semantic HTML tags.',
    });
  }

  const clampedScore = Math.max(0, Math.min(100, score));
  let grade: SeoHealthReport['grade'] = 'Excellent';
  if (clampedScore < 55) grade = 'Critical';
  else if (clampedScore < 75) grade = 'Needs Work';
  else if (clampedScore < 90) grade = 'Good';

  // Sort: critical first, then warning, then passed
  const order: Record<IssueSeverity, number> = { critical: 0, warning: 1, passed: 2 };
  diagnostics.sort((a, b) => order[a.severity] - order[b.severity]);

  return {
    score: clampedScore,
    grade,
    criticalCount: diagnostics.filter((d) => d.severity === 'critical').length,
    warningCount: diagnostics.filter((d) => d.severity === 'warning').length,
    passedCount: diagnostics.filter((d) => d.severity === 'passed').length,
    diagnostics,
  };
}

export function buildMarkdownReport(data: LinkAnalysisResponse, health: SeoHealthReport): string {
  const { brand, website, metadata, technical_seo_audit: audit, analysis } = data;
  const lines: string[] = [
    `# LinkPulse Audit Report: ${brand.name}`,
    ``,
    `- **URL:** ${website}`,
    `- **Category:** ${brand.category}`,
    `- **SEO Health Score:** ${health.score}/100 (${health.grade})`,
    `- **Critical Issues:** ${health.criticalCount} | **Warnings:** ${health.warningCount} | **Passed:** ${health.passedCount}`,
    `- **Model:** ${metadata.model_used} (${metadata.cached ? 'Cached' : 'Live'}) | **Latency:** ${metadata.processing_time_ms.toFixed(0)}ms`,
    ``,
    `## Executive Summary`,
    `${brand.summary}`,
    ``,
    `## Prioritized Technical Diagnostics`,
    ...health.diagnostics
      .filter((d) => d.severity !== 'passed')
      .map(
        (d) =>
          `- **[${d.severity.toUpperCase()}] ${d.title}** (${d.currentValue})\n  - *Impact:* ${d.impact}\n  - *Fix:* ${d.recommendation}`
      ),
    ``,
    `## Technical SEO Metrics`,
    `- **Title (${audit.title_char_count} chars):** ${audit.title || 'None'}`,
    `- **Meta Description (${audit.meta_description_char_count} chars):** ${audit.meta_description || 'None'}`,
    `- **Headings:** H1=${audit.h1_count}, H2=${audit.h2_count}, H3=${audit.h3_count}`,
    `- **Images:** ${audit.images_with_alt}/${audit.total_images} with alt text (${audit.images_missing_alt} missing)`,
    `- **Canonical:** ${audit.canonical_url || 'None'}`,
    `- **Schema Types:** ${audit.schema_types_detected.join(', ') || 'None'}`,
    ``,
    `## Recommended SEO Strategy`,
    `- **Primary Keyword:** ${analysis.seo_improvements.primary_keyword}`,
    `- **Recommended Title:** ${analysis.seo_improvements.recommended_title}`,
    `- **Recommended Meta:** ${analysis.seo_improvements.meta_description}`,
    ``,
    `## Competitors`,
    ...analysis.competitor_analysis.competitors.map(
      (c) => `- **${c.name}** (${c.main_service}) — Target: ${c.target_market}`
    ),
    ``,
    `## Target Search Queries`,
    ...analysis.target_search_queries.map(
      (q) => `- "${q.query}" [${q.platforms.join(', ')}] — *${q.intent}*`
    ),
  ];
  return lines.join('\n');
}
