# Citeline Screens — Phase 1 (`02-screens-p1.md`)

Every screen answers **one main question** in plain language for indie founders, small-site owners, creators, and students.

| Route | Nav Label | Single Question | Layout & States | Key Copy |
| :--- | :--- | :--- | :--- | :--- |
| `/` | **Overview** | *"How does AI see your site today, and what should you fix first?"* | 48px utility bar + 220px rail + URL input + 4-column `KpiStrip` + Top 3 Actions + `SupportCard`. Teaching empty state before first scan. | *"Enter any public URL for a free, zero-signup readiness check."* |
| `/prompts` | **Prompts** | *"Which buyer questions mention, recommend, or cite you?"* | Header + `"How was this measured?"` button + separated Mentioned/Recommended/Cited table with Wilson intervals + BYOK prompt CTA. | *"One AI answer is noise. Citeline runs each question multiple times..."* |
| `/sources` | **Sources** | *"Which third-party pages do AI engines rely on in your niche?"* | Header + Source Stack teaching empty state classifying `Earnable` (forums, directories) vs. `Owned` pages. | *"AI assistants rarely invent answers from scratch—they pull from Reddit threads, review sites, listicles, and docs."* |
| `/fix` | **Fix** | *"What exact snippet or page change should you ship next?"* | Header + Prioritized Fix Queue (`robots.txt`, `JSON-LD`, `llms.txt`) with effort tags (`S/M/L`) and template badges. | *"Every problem maps to a concrete, copy-pasteable fix—never vague advice."* |
| `/audit` | **Audit** | *"Can AI crawlers read your site cleanly without hitting blockers?"* | Header + `Rubric` drawer button + `Share / Export` button + Crawler/HTML/Schema summary + `SupportCard`. | *"Checks your public HTML, robots.txt bot rules, JSON-LD entities, and llms.txt using deterministic rules."* |
| `/onboarding` | *(Flow)* | *"Confirm site, approve ~10 prompts, pick region/engines."* | 3-step linear wizard with progress meter and `localStorage` auto-save; ends on `/`. | *"Step X of 3 · saved automatically"* |
| `/login` | *(Auth)* | *"Sign in to save your site and prompts."* | Centered card with Email Magic Link + Google OAuth (Supabase Auth). | *"No password needed. We send a one-time magic link to your email."* |
| `/styleguide` | *(QA)* | *"Do all primitives pass contrast, keyboard, and state checks?"* | Interactive showcase of 21 primitives across default, hover, focus-visible, disabled, loading, and error states. | *"Every primitive verified across all states."* |
