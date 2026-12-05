---
description: Re-check current free-tier limits and terms for every service in the stack
---
1. For each service in `free-tier-playbook`, open its official pricing or limits page and record: free limits, commercial-use terms, pause or suspend behaviour, upgrade trigger, date checked.
2. Write results to `docs/free-tier-limits.md` with source URLs. Flag anything that changed since the playbook snapshot.
3. For the Gemini API, run a small probe on the project key to measure real model availability and latency and record it.
4. Recompute the capacity math and report how many users per week the free quota supports.
5. Do not enable billing or add paid services.
