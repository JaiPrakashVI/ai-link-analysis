# Citeline Deterministic Fix Generator (`docs/audit/fixes.md`)

`app/fixes/generator.py` turns audit findings into copy-ready snippets and unified diffs **without any LLM calls**.

## Supported Deterministic Fixes
1. **`fix-robots-ai-crawlers` (`robots.txt`, Effort: `S`)**: Allows AI search & citation bots (`OAI-SearchBot`, `Claude-SearchBot`, `PerplexityBot`, `Googlebot`, `Applebot`) while keeping optional commented `Disallow` examples for training-only bots.
2. **`fix-structured-data-org` (`index.html <head>`, Effort: `S`)**: Generates `Organization` and `WebSite` JSON-LD (`@graph`) with `sameAs`.
3. **`fix-basics-meta` (`index.html <head>`, Effort: `S`)**: Generates `<title>`, `<meta name="description">`, `<link rel="canonical">`, and Open Graph tags.
4. **`fix-answer-readiness-faq` (`index.html <main>`, Effort: `M`)**: Generates an answer-first HTML `<section>` paired with `FAQPage` JSON-LD.
5. **`fix-raw-html-ssr` (`index.html`, Effort: `L`)**: Provides a semantic `<main>` pre-render/SSR scaffold replacing empty `#root` shells.
6. **`fix-llms-txt` (`public/llms.txt`, Effort: `S`)**: Generates a clean Markdown `/llms.txt` index.

## Honesty & "Your facts" Rules
- Missing user facts render explicit `TODO: ...` placeholders rather than invented marketing copy.
- Updating `"Your facts"` (`POST /api/audit/{id}/fixes/render`) re-renders all fixes deterministically.
- Every fix labels its `expected_effect` as a **Hypothesis** and never promises AI rankings or citations.
