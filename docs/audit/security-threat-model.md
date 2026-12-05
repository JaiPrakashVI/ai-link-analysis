# Audit Engine Security & Threat Model (`docs/audit/security-threat-model.md`)

## 1. SSRF & Network Boundary Defenses (`app/audit/fetcher.py`)
- **Allowed schemes:** `http://` and `https://` only (`file://`, `ftp://`, `gopher://`, `javascript:` rejected).
- **Credentials & ports:** Embedded `user:pass@host` rejected; only ports `80` and `443` allowed.
- **DNS & IP validation:** Resolves A/AAAA records via `socket.getaddrinfo` before every request and blocks all private, loopback (`127.0.0.0/8`, `::1`), link-local / cloud metadata (`169.254.0.0/16`), multicast, and reserved IP ranges.
- **Redirect hop re-validation:** `follow_redirects=False` in `httpx`; up to 5 hops are manually inspected and re-validated against DNS + IP blocklists to defeat open-redirect SSRF and DNS rebinding.
- **Timeouts & size caps:** 10s total request timeout; streaming read capped at **2 MB** (`2,097,152` bytes) for HTML and **512 KB** for `robots.txt` / `llms.txt`.

## 2. Abuse, Scraping & Privacy Controls
- **Polite crawling:** Sends `CitelineAuditBot/1.0 (+https://citeline.app/bot)` and respects `Disallow: /` for `CitelineAuditBot` in `robots.txt` via `Protego`.
- **Rate limiting & bot trap:** `slowapi` limits `POST /api/audit` to `20/minute` per client IP; hidden honeypot field (`hp_field`) rejects automated form spam.
- **Public result privacy (`/r/:id`):** Uses 128-bit URL-safe random IDs (`secrets.token_urlsafe(12)`), sets `<meta name="robots" content="noindex, nofollow">`, provides an immediate `DELETE /api/audit/{id}` button, and revokes all `anon` access in `supabase/migrations/0002_audit_engine.sql`.
