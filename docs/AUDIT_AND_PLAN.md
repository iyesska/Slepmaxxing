# Slepmaxxing — Audit & Implementation Plan

> Phase 1 deliverable (audit-first). Generated before code transformation.
> Date: 2026-12-21. Workspace: cloned from `circadia-bio/SleepDiaries` (MIT).

## 1. Product decision (confirmed)

- **Name:** Slepmaxxing
- **Goal:** premium sleep/recovery mobile app (iOS + Android), own identity (not a Somnr copy).
- **Platform priority:** Android first, **Expo development build** (native modules allowed). iOS prepared.
- **Language (UI):** Spanish (v1). i18n-ready structure.
- **Data:** local-first, no paid AI APIs, no fake measurements, no medical diagnoses.
- **AI coach:** local rule/heuristic engine (transparent, evidence-based).

## 2. V1 scope (confirmed)

### In v1 (build now)
- Dashboard + transparent Sleep Score + history.
- Manual sleep-session tracking (start/end, interruptions, edit, source, notes).
- Sleep journal (mood, energy, perceived sleep quality, caffeine, exercise, stress, activities, notes) + correlations.
- Sleep debt + personalized goals.
- Circadian rhythm (bedtime/wake regularity, schedule visualization, recommendations).
- Reliable local alarms (multiple, repeat days, snooze, sound/vibration/gradual volume, background-capable notification scheduling).
- Insights/reports (weekly/monthly, charts, comparisons) + CSV/JSON export.
- Local AI Sleep Coach (rules, explains "why" with user data).

### Designed but deferred (phase 2+)
- Apple HealthKit / Android Health Connect sync (interfaces prepared; `source` field present).
- Supabase auth + cloud sync (local-first now; sync interface prepared).
- Sleep-stage wake-up (only with real real-time signal — not faked).
- Light mode.
- Automatic wearable import.

## 3. Reference repo audit (verified 2026-12-21)

| Repo | License | Stack (verified) | Status | Reuse decision |
|---|---|---|---:|---|
| `circadia-bio/SleepDiaries` | MIT | Expo ~55, RN 0.83.2, React 19, JS, Expo Router, AsyncStorage, react-native-paper, expo-notifications | 3 stars, pushed 2026-10-23, active | **FOUNDATION.** Reuse/adapt: diary entry concept -> journal, metrics math (`sleepLatency/sleepDuration/sleepEfficiency/WASO`), export/share pattern, local persistence pattern, Expo Router shell, notification permission pattern. Replace: JS->TS, AsyncStorage->SQLite, branding, IA, UI, data model. |
| `hello-nyxo/nyxo-app` | GPL-3.0 | RN 0.72.4 (not Expo-managed), TS, Redux, AWS Amplify/AppSync/Auth0, RN Navigation, Styled Components | 303 stars, pushed 2026-12-20 | **REFERENCE ONLY (no code copy).** Useful for product scope ideas (coaching/habits/insights). Incompatible stack + copyleft license. |
| `Vic-41148/somn` | GPL-3.0 | Native Android (Kotlin, Jetpack Compose, Room, Hilt, WorkManager) | 21 stars, pushed 2026-12-21 | **REFERENCE ONLY.** Alarm reliability/score/on-device privacy behavior ideas. Not RN; GPL. |
| `KrishGopi1/Drift` | MIT | Native Android (Kotlin, Compose, Health Connect), offline-first | 4 stars, pushed 2026-10-21 | **REFERENCE ONLY.** Sleep debt/circadian/energy/offline concepts. Not RN. |
| `Alperengozum/Sleepwell` | Apache-2.0 | Expo ~49, RN 0.72, TS, Redux, Notifee, NativeWind | 40 stars, pushed 2025-12-29 | **REFERENCE ONLY.** Sleep-cycle calculator/alarm UX idea. Too old / incompatible deps. |

**License rule:** no GPL code copied into MIT-derived base. Concepts reimplemented cleanly.

## 4. Foundation audit (SleepDiaries)

- Entry: `expo-router/entry`, routes in `app/`.
- Data: AsyncStorage (`storage/storage.js`), entries keyed by `date-type` (morning/evening questionnaire answers). Context: `storage/EntriesContext.jsx`.
- Domain math: `utils/metrics.js` (TST/efficiency/SOL/WASO/quality/restedness), `utils/stats.js` (counts/streak). Good seed, but diary-shaped.
- Export: CSV/JSON in storage layer (good pattern to preserve).
- Notifications: `storage/notifications.js` uses `expo-notifications` (reminders). No real alarm clock.
- UI: light clinical theme, image-heavy cards, react-native-paper not deeply used.
- Tests: Jest + jest-expo configured; existing `__tests__`.
- Gaps for Slepmaxxing: no TS, no SQLite, no Zustand, no charts, no sleep sessions model, no score, no debt/circadian/coach/alarms CRUD, no 5-tab product IA.

## 5. Target architecture

```text
app/                         # Expo Router (thin screens)
  _layout.tsx
  (tabs)/_layout.tsx         # Inicio | Sueño | Insights | Diario | Perfil
  (tabs)/index.tsx           # Dashboard/Home
  (tabs)/sleep.tsx           # Sessions list + add
  (tabs)/insights.tsx        # Charts/reports/export
  (tabs)/journal.tsx         # Journal entries/correlations
  (tabs)/profile.tsx         # Goals, settings, alarms, coach, data
  sleep/[id].tsx             # Session detail/edit
  sleep/new.tsx              # Manual session/log
  alarms/index.tsx
  alarms/[id].tsx
src/
  core/                      # types, date utils, ids, constants
  domain/                    # PURE business logic (testable)
    sleep/                   # session metrics, normalization
    score/                   # SleepScore formula + explanation
    debt/                    # sleep debt
    circadian/               # regularity/schedule
    coach/                   # rule engine (local)
    alarms/                  # alarm model/helpers
  data/
    db/                      # expo-sqlite schema + migrations + client
    repositories/            # sessions/journal/goals/alarms/prefs repos
    export/                  # csv/json export
  services/
    notifications/           # channels, schedule/cancel
    health/                  # HealthProvider interface (noop v1)
    sync/                    # SyncProvider interface (noop v1)
  store/                     # Zustand stores
  ui/
    theme/                   # tokens, colors, typography, spacing
    components/              # Card, Button, Input, Chart wrappers, etc.
  i18n/                      # es strings
```

## 6. Data model (SQLite)

- `sleep_sessions`: id, start_at, end_at, timezone_offset, duration_minutes, time_in_bed_minutes, interruptions_count, interruption_minutes, quality_rating, source (`manual|imported|health_connect|healthkit`), notes, created_at, updated_at.
- `sleep_interruptions`: id, session_id, start_at, end_at, minutes, note.
- `journal_entries`: id, date (YYYY-MM-DD), mood_1_5, energy_1_5, sleep_quality_1_5, caffeine_mg_or_level, exercise_minutes, stress_1_5, activities_text, notes, created_at, updated_at.
- `sleep_goals`: id, target_sleep_minutes, target_bedtime, target_wake_time, is_active, created_at.
- `alarms`: id, label, time_hhmm, days_csv, enabled, sound, vibrate, gradual_volume, snooze_minutes, smart_window_minutes, created_at, updated_at.
- `app_prefs`: key, value.
- Future-ready (unused v1): `sync_outbox`, `health_sources`.

All IDs UUID; timestamps ISO; dates local `YYYY-MM-DD`.

## 7. Sleep Score (transparent)

Total 0-100 (weights). Missing-data-aware (reweights remaining components and shows "datos insuficientes").

- **Duration (35):** closeness to personal goal (default 480 min). 100 at goal; linear down to 0 at <=50% or >=150%.
- **Efficiency (20):** asleep/time-in-bed %. 100 at >=90, 0 at <=60.
- **Regularity (20):** std-dev/mean absolute deviation of bedtime+wake time over last 7 days (lower = better).
- **Continuity (15):** interruption count + interruption minutes penalty.
- **Recent debt (10):** 7-day accumulated deficit vs goal.

Displayed with per-component breakdown and plain-language explanation. Limitations documented in-app and in `docs/sleep-score.md`.

## 8. Alarms (Android-first, honest)

- Use `expo-notifications` scheduled notifications with a dedicated Android channel (high importance), custom sound/vibration settings.
- CRUD: multiple alarms, day-of-week repeat, snooze, gradual volume (best-effort via settings), label.
- Background: schedule next triggers; reschedule on app open/boot-handled event where supported.
- Limitation (documented): not a certified bedside alarm clock replacement on all OEMs; users should keep a backup alarm for critical wake-ups. No sleep-stage wake (no real signal).

## 9. AI Coach (local rules)

Inputs: last 7/30 days sessions, score components, debt, circadian regularity, journal tags (caffeine/stress/exercise).
Outputs: prioritized insights with evidence strings and confidence based on sample size.
Examples:
- "Tu hora de dormir varió 78 min esta semana" -> regularity recommendation.
- "En días con cafeína alta dormiste 42 min menos (promedio)" -> correlation observation.
- "Deuda acumulada: 3h 20m" -> recovery plan.
No diagnoses, no medical claims, no external API.

## 10. Risks / mitigations

- **Alarm reliability (OEM/background limits):** use notification channel + exact-style scheduling where available; document limitation; test on Android device.
- **JS->TS migration churn:** allowJs/strict gradual; domain layer TS-first.
- **Victory Native version/Skia:** prefer SVG-based `victory-native` compatible with RN SVG already present; fallback to simple SVG charts if build issues.
- **Scope creep:** v1 excludes Health Connect/Supabase; interfaces only.

## 11. Phase execution status

- [x] Phase 1: audit + plan
- [ ] Phase 2: foundation (rebrand, TS, SQLite, Zustand, theme, nav)
- [ ] Phase 3: core modules
- [ ] Phase 4: QA/hardening
- [ ] Phase 5: health/sync (post-v1)
