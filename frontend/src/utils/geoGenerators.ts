import type { LinkAnalysisResponse } from '../types';

export interface GeoCheckItem {
  id: string;
  label: string;
  status: 'pass' | 'warn' | 'fail';
  metric: string;
  detail: string;
}

export interface GeoReadinessReport {
  score: number;
  estimatedTokens: number;
  checks: GeoCheckItem[];
}

export function computeGeoReadiness(data: LinkAnalysisResponse): GeoReadinessReport {
  const { technical_seo_audit: audit, analysis } = data;
  const estimatedTokens = Math.round(audit.content_char_count / 4);
  const checks: GeoCheckItem[] = [];
  let score = 100;

  // 1. Token Budget & RAG Context Fit
  if (estimatedTokens < 150) {
    score -= 22;
    checks.push({
      id: 'token-budget',
      label: 'RAG Extractable Token Budget',
      status: 'fail',
      metric: `~${estimatedTokens} tokens`,
      detail: 'Too little server-rendered text. AI crawlers (GPTBot, PerplexityBot) often skip JS-heavy or thin pages.',
    });
  } else if (estimatedTokens > 3750) {
    score -= 6;
    checks.push({
      id: 'token-budget',
      label: 'RAG Extractable Token Budget',
      status: 'warn',
      metric: `~${estimatedTokens.toLocaleString()} tokens`,
      detail: 'Dense page copy. Ensure core product positioning sits in the first 1,500 tokens before chunk truncation.',
    });
  } else {
    checks.push({
      id: 'token-budget',
      label: 'RAG Extractable Token Budget',
      status: 'pass',
      metric: `~${estimatedTokens.toLocaleString()} tokens`,
      detail: 'Optimal semantic density for single-pass LLM retrieval and citation extraction.',
    });
  }

  // 2. Entity Grounding (JSON-LD Schema)
  if (!audit.has_schema_markup || audit.schema_types_detected.length === 0) {
    score -= 25;
    checks.push({
      id: 'entity-schema',
      label: 'JSON-LD Entity Grounding',
      status: 'fail',
      metric: '0 schemas',
      detail: 'No structured JSON-LD found. Use the Schema Patch on the right to anchor Organization & Service entities.',
    });
  } else {
    checks.push({
      id: 'entity-schema',
      label: 'JSON-LD Entity Grounding',
      status: 'pass',
      metric: `${audit.schema_types_detected.length} schemas`,
      detail: `Detected ${audit.schema_types_detected.slice(0, 4).join(', ')} for unambiguous entity disambiguation.`,
    });
  }

  // 3. Semantic Heading Chunking
  if (audit.h1_count === 1 && audit.h2_count >= 2) {
    checks.push({
      id: 'heading-chunks',
      label: 'Semantic Heading Chunking (H1/H2)',
      status: 'pass',
      metric: `${audit.h1_count} H1 · ${audit.h2_count} H2`,
      detail: 'Clean document outline allows RAG splitters to index answers by section.',
    });
  } else {
    score -= 12;
    checks.push({
      id: 'heading-chunks',
      label: 'Semantic Heading Chunking (H1/H2)',
      status: 'warn',
      metric: `${audit.h1_count} H1 · ${audit.h2_count} H2`,
      detail: 'Use exactly 1 H1 and multiple H2 question/topic headers so answer engines extract clean passages.',
    });
  }

  // 4. Canonical Source Authority
  if (audit.canonical_url) {
    checks.push({
      id: 'canonical-geo',
      label: 'Canonical Citation Target',
      status: 'pass',
      metric: 'Declared',
      detail: `Consolidates AI citation attribution to ${audit.canonical_url}.`,
    });
  } else {
    score -= 10;
    checks.push({
      id: 'canonical-geo',
      label: 'Canonical Citation Target',
      status: 'warn',
      metric: 'Missing',
      detail: 'Declare a canonical URL so conversational engines attribute links to your primary domain.',
    });
  }

  // 5. Explicit Service Clarity
  const explicitCount = analysis.top_services.filter(
    (s) => s.extraction_source === 'Explicitly stated on website'
  ).length;
  if (explicitCount >= 2) {
    checks.push({
      id: 'explicit-facts',
      label: 'Explicit Product & Service Fact Density',
      status: 'pass',
      metric: `${explicitCount}/${analysis.top_services.length} explicit`,
      detail: 'Core offerings are stated directly in HTML copy rather than requiring LLM inference.',
    });
  } else {
    score -= 10;
    checks.push({
      id: 'explicit-facts',
      label: 'Explicit Product & Service Fact Density',
      status: 'warn',
      metric: `${explicitCount}/${analysis.top_services.length} explicit`,
      detail: 'Add clearer, unambiguous product capability statements and comparison facts to reduce AI hallucination risk.',
    });
  }

  return {
    score: Math.max(0, Math.min(100, score)),
    estimatedTokens,
    checks,
  };
}

export function generateLlmsTxt(data: LinkAnalysisResponse): string {
  const { brand, website, analysis } = data;
  const lines: string[] = [
    `# ${brand.name}`,
    ``,
    `> ${brand.summary}`,
    ``,
    `- Canonical URL: ${website}`,
    `- Category: ${brand.category}`,
    `- Primary Audience: ${analysis.target_audience.primary_audience}`,
    `- Geographic Focus: ${analysis.target_audience.geographical_focus}`,
    ``,
    `## Core Offerings`,
    ...analysis.top_services.map(
      (svc) => `- **${svc.service_name}**: ${svc.description} (Benefit: ${svc.main_benefit})`
    ),
    ``,
    `## Key Target Topics`,
    `- Primary: ${analysis.seo_improvements.primary_keyword}`,
    ...analysis.seo_improvements.secondary_keywords.map((kw) => `- ${kw}`),
    ``,
    `## Suggested Citation Pages`,
    ...analysis.seo_improvements.supporting_content.map(
      (item) => `- [${item.title}](${website}) — ${item.type}: ${item.description}`
    ),
  ];

  return lines.join('\n');
}

export function generateJsonLdPatch(data: LinkAnalysisResponse): string {
  const { brand, website, analysis, technical_seo_audit: audit } = data;
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        name: brand.name,
        url: website,
        description: brand.summary,
        ...(audit.og_tags['og:image'] ? { logo: audit.og_tags['og:image'] } : {}),
      },
      {
        '@type': 'WebSite',
        name: brand.name,
        url: website,
        description: analysis.seo_improvements.meta_description,
      },
      ...analysis.top_services.slice(0, 3).map((svc) => ({
        '@type': 'Service',
        name: svc.service_name,
        description: svc.description,
        provider: {
          '@type': 'Organization',
          name: brand.name,
        },
        areaServed: analysis.target_audience.geographical_focus,
      })),
    ],
  };

  return `<script type="application/ld+json">\n${JSON.stringify(schema, null, 2)}\n</script>`;
}
