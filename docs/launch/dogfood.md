# Dogfood Audit: Running Citeline Against Citeline (`frontend/dist`)

Citeline's own static readiness analyzer (`app.audit.checks.run_all_checks`) was executed directly against the production build artifacts in `frontend/dist/` (`index.html`, `robots.txt`, `llms.txt`, `sitemap.xml`).

## Initial Bug Caught by Dogfooding
- On the first dogfood run (`55/100`), `basics_indexability` flagged `missing: rel=canonical` even though `<link rel="canonical" ...>` was present. Inspection revealed a real BeautifulSoup bug in `app/audit/checks.py` line 575 (`attrs={"rel": lambda v: ...}` receives individual list strings rather than the full `rel` list). Fixing that line resolved the false negative for all sites with `<link rel="canonical">`.

## Latest Measured Score (`frontend/dist`)
- **Overall Static Score:** **85 / 100**

| Check ID | Status | Score | Observed Evidence |
|---|---|---|---|
| `robots_ai_crawlers` | `pass` | `20.0 / 20.0` | `robots.txt` allows `OAI-SearchBot`, `Claude-SearchBot`, `PerplexityBot`, `Googlebot`, `Applebot`. |
| `raw_html_visibility` | `fail` | `0.0 / 15.0` | Very little text with `<noscript>` fallback: only 9 words (51 chars) in raw visible HTML (`_extract_visible_text` intentionally excludes `<noscript>` because some crawlers ignore it). |
| `structured_data` | `pass` | `20.0 / 20.0` | Found `Organization`, `SoftwareApplication`, and `FAQPage` JSON-LD matching visible landing page FAQ text. |
| `answer_readiness` | `pass` | `15.0 / 15.0` | Detected 2 question headings, 3 concise answer-sized paragraphs, 1 list. |
| `entity_clarity` | `pass` | `15.0 / 15.0` | Clear brand identity across `<title>` and `<h1>`, with About/Contact links. |
| `basics_indexability` | `pass` | `15.0 / 15.0` | HTTPS, HTTP 200, `<title>`, meta description, `rel="canonical"`, and `sitemap.xml` all present. |
| `llms_txt` | `pass` | `0.0 / 0.0` (info) | Found `/llms.txt` (`2010` chars). |
| `pagespeed` | `not-measured` | `0.0 / 0.0` | Not measured (no PageSpeed API key; never lowers score). |

## Honest Takeaway
- **6 of 7 deterministic checks pass**. The remaining `raw_html_visibility` gap (`0/15`) reflects Vite's client-side `<div id="root"></div>` architecture: `<noscript>` gives basic fallback metadata, while full static prerendering (`vite-plugin-prerender` or pre-rendered landing HTML) is the clean Phase 1 upgrade to push raw-HTML visibility to `100/100`.
