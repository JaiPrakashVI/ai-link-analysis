# Fact Sheet & Wrong-Facts Detector (`docs/insight/facts.md`)

`app/facts/detector.py` pairs a user-maintained Fact Sheet (`brand_name`, `founding_year`, `location`, `pricing_summary`, `claims_never_make`) with `rapidfuzz` partial matching and numeric/year/currency rules across stored API runs and `user-pasted` answers.

## Result Classes & Guardrails
- **`possible_contradiction`:** Exact quote + conflicting fact sheet entry (negated sentences like *"is not SOC 2 certified"* are excluded to prevent false positives).
- **`unverified_claim`:** Contains dates/prices not yet captured in your Fact Sheet.
- **`matches`:** Corroborates the Fact Sheet.
- Users can **Confirm** or **Dismiss ("this is correct")** every finding. All correction advice points strictly to official owned properties (homepage, About page, Organization JSON-LD).
