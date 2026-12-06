---
name: safe-url-fetching
description: SSRF defense checklist, redirect and size limits, DNS rebinding guards, and polite crawling rules for public URL auditing. Use whenever fetching untrusted user-supplied URLs.
---
# Safe URL Fetching Checklist
1. **Protocol & Port:** Allow only `http://` and `https://` on ports `80` and `443` (or default). Reject userinfo (`user:pass@host`).
2. **Pre-Flight DNS & IP Check:** Resolve all `A` and `AAAA` records via `socket.getaddrinfo`. Unroll IPv4-mapped IPv6 (`::ffff:127.0.0.1`). Block loopback, private RFC 1918, link-local / cloud metadata (`169.254.0.0/16`, `fd00:ec2::254`), CGNAT (`100.64.0.0/10`), multicast, and reserved ranges.
3. **DNS Rebinding Defense:** Pin or re-validate resolved IPs right before/during connection, and re-run SSRF validation on every `3xx` redirect `Location` hop (max 5 redirects).
4. **Resource Caps (Render Free Tier):** 10s request timeout, ~2 MB response body cap (abort streaming early), `text/html` / `text/plain` content-type check, gzip bomb protection.
5. **Polite Crawling:** Identify with an honest `User-Agent` (`CitelineAuditBot/1.0 (+https://citeline.app/bot)`), respect `robots.txt` for our own fetcher, enforce per-IP and per-domain rate limits, and offer **Paste-HTML mode** if a site blocks automated fetches.
