---
name: experiment-honesty
description: Before/after measurement pitfalls, Wilson interval overlap, minimum windows, and honest 'consistent with' wording.
---
# Experiment Honesty
- **Minimum Thresholds:** Require both pre-fix and post-fix windows to meet minimum window length (`>= 7` days recommended, or minimum `n >= 5` runs per window) before computing a comparison readout.
- **Comparison Rule:** Use 95% Wilson score interval non-overlap (`intervals_overlap`). When intervals overlap or `n < 5`, display `"No clear change yet (within run-to-run noise)"`.
- **Honest Wording:** Only when intervals separate cleanly, report `"Consistent with an improvement"` or `"Consistent with a decline"`—**never** claim direct causation, and warn if other changes or prompt edits occurred during the window.
- **Control Prompt Set:** Allow selecting unchanged control prompts to detect global model/seasonality shifts.
