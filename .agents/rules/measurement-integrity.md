---
trigger: model_decision
description: Apply when writing code or copy that computes, stores or displays any visibility score, metric, trend or report
---
# Measurement integrity
- One prompt run is one data point. Multi-sample every prompt (5–20 runs per engine when budget allows; fewer on free tier, always shown).
- Store per run: prompt, engine, model id, timestamp, full answer, extracted brands, cited URLs, sentiment label.
- Report appearance rate with sample size and interval (Wilson interval is fine). Never show a single run as a rank.
- Separate Mentioned, Recommended, Cited-with-URL.
- Day-to-day movement within the interval is noise. Do not alert on it.
- Every chart has a measurement drawer: engines, model ids, runs, prompt set, date range.
