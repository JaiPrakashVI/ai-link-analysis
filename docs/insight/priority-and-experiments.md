# Fix Priority Formula, Markers & Experiment Honesty (`docs/insight/priority-and-experiments.md`)

## Transparent Priority Formula (`app/insight/service.py`)
```
priority_score = round((severity_weight * max(1, breadth)) / effort_divisor, 2)
```
- `severity_weight`: `critical = 10`, `high = 7`, `medium = 4`, `low = 2`
- `effort_divisor`: `S = 1.0`, `M = 1.8`, `L = 3.0`
- `breadth`: number of prompts or pages affected

## Shipped Markers & Before/After Experiments
- Clicking **Mark shipped** logs a `fix_events` marker plotted as a `<ReferenceLine>` on the Overview trend chart (with a keyboard-accessible text list below the chart).
- Experiment evaluation enforces minimum sample sizes (`n >= 5` in both pre and post windows) and warns when windows are under 7 days or other changes overlapped.
- Uses 95% Wilson score interval non-overlap (`intervals_overlap`): reports **`"No clear change yet"`** inside noise, or **`"Consistent with an improvement / decline (not proof of causation)"`** when intervals separate.
