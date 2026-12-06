# Structural Page Comparison (`docs/insight/compare.md`)

`app/compare/engine.py` reuses Citeline's SSRF-guarded fetcher (`app/audit/fetcher.py`), BeautifulSoup + `lxml`, and `extruct` to compare your page against any cited competitor/article URL **with zero LLM calls**.

## Metrics Compared
- Extractable word count
- Headings & question-style headings
- Opening answer-first paragraph (15–90 words)
- HTML tables & lists
- JSON-LD / Microdata schema types
- Visible `<time>` / publication date & author/Organization identity
- Outbound reference links

## Honesty Standard
Every plain-language diff (`"They have N comparison/data table(s); your page has 0"`) is explicitly labeled as a **Hypothesis**: we cannot observe which exact passage an AI engine retrieved or weighted.
