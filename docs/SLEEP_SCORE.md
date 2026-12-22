# Sleep Score (v1)

Transparent, local, no black box. Computed only from data the user logged.

## Components (0-100 total)

| Component | Weight | How it is computed |
|---|---:|---|
| Duration | 35 | Distance from personal sleep goal (default 480 min). 100 at goal; linear decay to 0 at <=50% or >=150% of goal. |
| Efficiency | 20 | `asleep_minutes / time_in_bed_minutes * 100` mapped: >=90% => 100, <=60% => 0, linear between. If unavailable, component is marked insufficient. |
| Regularity | 20 | Bedtime/wake-time consistency over last 7 days (circular std-dev minutes). <=20 min => 100, >=180 min => 0. Needs >=3 sessions. |
| Continuity | 15 | Penalty for interruptions: count * 8 + interruption_minutes * 0.5, capped. 0 penalty => 100. |
| Recent debt | 10 | 7-day deficit vs goal. 0 deficit => 100; deficit >= 10h => 0.

## Missing data
If a component cannot be computed, it is excluded and the remaining weights are re-normalized. The UI shows "Datos insuficientes" and the sample size.

## Limitations
- Manual/imported logs can be inaccurate.
- No sleep-stage measurement in v1.
- Not a medical or diagnostic score.
- Correlations shown by coach/insights are observational, not causal.
