# Premium UX/UI redesign — Heavy

Integral UX/UI + interaction + performance rework of the Expo/React Native app (expo-router, expo-sqlite, reanimated 4, gesture-handler, expo-haptics already installed), referencing the product quality of Hevy without copying it.
Branch `feat/premium-redesign`, based on `feat/hallmark-redesign` (36c5ea6) + 6c923cc (Gradle JDK 17). Replaces the Hallmark Sport identity.

## Specs

- S1 — Identity: "Nueva identidad premium" — new system: native-feeling sans, dark by default (light kept), one restrained accent, subtle surfaces; Sport (condensed caps, volt, rule-only layout) is retired.
- S2 — Bugs: "Sí, primero los críticos" — fix the audit's blocking bugs first, in commits separate from design.
- S3 — Navigation: "Sí, reestructura" — tabs may be merged/reordered, a persistent active-session bar and bottom sheets may be added; existing routes keep resolving (redirect if moved) and all data/business logic is preserved.
- S4 — Performance: "Arranco yo el emulador" — measure on emulator Medium_Phone (Android 17, 1080x2400) before and after with adb (am start -W, dumpsys gfxinfo); release builds only. Never claim 60 FPS without the measurement.
- S5 — Brief (user prompt "Remodelación integral de UX/UI — Experiencia premium"): native feel, functional minimalism, consistency; tokens for spacing, type, semantic colour, radius, icons, motion (120–300 ms, natural curves); reusable components with all interactive states; pressed feedback, haptics on relevant actions, skeletons where useful, safe optimistic updates, layout without jumps, keyboard + safe areas, reduced-motion respected; empty/loading/error states everywhere; fewer taps for frequent actions; one-hand reach for primary actions; no gradients/shadow abuse/nested cards/decoration.
- S6 — Preserve: business logic, DB schema/data, features, testIDs and accessibility labels; no unnecessary dependencies (prefer reanimated, gesture-handler, haptics, safe-area already installed; removing the now-unused Google font packages is allowed).
- S7 — Checks: `npx tsc --noEmit` clean, `npx jest --runInBand` green, `npx eslint .` no new issues, web + android export succeed.

## Design system brief (T2 input, decided by the orchestrator under S1/S5)

- Type: platform system font (SF Pro / Roboto) — drop the Google font packages and the font-loading gate (faster cold start). Scale: largeTitle 32/38 w700, title1 24/30 w700, title2 20/26 w600, headline 17/22 w600, body 17/22 w400, callout 15/20 w400, subhead 15/20 w500, footnote 13/18 w400, caption 12/16 w500. Numbers always `fontVariant: ['tabular-nums']`. No uppercase, no letter-spacing.
- Colour (semantic, dark default): background #0B0B0C, surface #161618, surfaceRaised #1F1F22, fill (inputs/controls) #26262A, separator rgba(255,255,255,0.08), text #F5F5F7, textSecondary #A1A1A6, textTertiary #6E6E73, accent #FF6A1F, onAccent #0B0B0C, accentSubtle rgba(255,106,31,0.14), success #30D158, danger #FF453A, warning #FFD60A, scrim rgba(0,0,0,0.5). Light: background #F2F2F7, surface #FFFFFF, surfaceRaised #FFFFFF, fill #E9E9EE, separator rgba(0,0,0,0.08), text #111113, textSecondary #6B6B70, textTertiary #9A9AA0, accent #E8590C, onAccent #FFFFFF, accentSubtle rgba(232,89,12,0.12), success #248A3D, danger #D70015. Accent marks the primary action, selection, progress and completed sets only.
- Space 4pt: 4, 8, 12, 16, 20, 24, 32, 40; screen gutter 16; list row min height 52; hit target ≥44.
- Radius: 8 controls/chips, 12 grouped lists and inputs, 16 large surfaces, 24 sheet top corners. No nested surfaces; grouped inset lists (iOS-settings style) over cards; no shadows except the sheet.
- Motion: durations 120 (press), 200 (state/expand), 280 (enter/sheet); easing standard bezier(0.2,0,0,1), exit bezier(0.4,0,1,1); spring {damping 20, stiffness 260} for sheets/drag. Press feedback = scale 0.97 + opacity 0.9 on UI thread (reanimated). All motion gated by reanimated useReducedMotion.
- Haptics: selection → selectionAsync; primary confirm → impact Light; set completed / workout finished → notification Success; destructive confirm → notification Warning. Web: no-op.
- Icons: Ionicons only, outline for inactive / filled for active tab, sizes 20/24/28.
- Components (src/ui/): tokens, ThemeProvider (keeps persisted mode API), Text (variant prop), Screen (safe areas + keyboard), Header/LargeTitle, Pressable (scale+haptic), Button (primary/secondary/tertiary/destructive, loading), IconButton, ListGroup + ListRow (chevron, value, switch, destructive), TextField, NumericField (decimal-pad, select-on-focus), SegmentedControl, Chip, BottomSheet (reanimated + gesture-handler, Modal-based, drag to dismiss), Skeleton (shimmer off under reduced motion), EmptyState, ErrorState, Toast with undo action, ProgressRing/Bar if needed.

## Tasks

- T0 — S4 — Baseline: release APK of 6c923cc on emulator, cold start + gfxinfo on tab switches and list scroll — commit: n/a (L4)
- T1 — S2, S6 — Critical/high bug fixes from the audit: routine screen crash (stray `\` text nodes, undefined `exerciseId` block), cross-platform confirm helper (native Alert / web window.confirm) for routine/exercise/set delete and finish workout, PRAGMA foreign_keys every launch + orphan cleanup, Health Connect check-vs-request, iOS pedometer permission, exercise delete status — commit: (fix: critical audit bugs)
- T2 — S1, S5, S6 — Design system: tokens (colour semantic dark/light, spacing 4pt, type scale on system font, radius, elevation, motion durations/easings, haptics map), primitives (Screen, Surface, ListRow, Button variants, IconButton, TextField, NumericField, SegmentedControl, Chip, BottomSheet, Skeleton, EmptyState/ErrorState, Toast/undo, PressableScale), reduced-motion hook — commit: (feat(ui): premium design system)
- T3 — S3, S5 — Navigation: new tab structure, active-session mini-bar, stack transitions, header system, settings entry — commit: _pending_
- T4 — S5 — Workout flow (core): start from routine, session screen (set rows, numeric inputs, complete-set feedback, add set, finish), Entrenar tab — commit: _pending_
- T5 — S5 — Routines + exercises: routine list/editor (reorder, add exercises via sheet), exercise library/browser/editor — commit: _pending_
- T6 — S5 — Home + history + settings: dashboard, history calendar/list/detail, settings — commit: _pending_
- T7 — S4, S5 — Performance pass: list virtualization, memoization, DB call dedupe, transitions; after-measurement vs T0 — commit: _pending_
- T8 — S7 — Verification: checks + independent verify + device walkthrough — commit: _pending_

## Log

- L1 — User answers: Identidad "Nueva identidad premium (Recomendado)"; Bugs "Sí, primero los críticos (Recomendado)"; Navegación "Sí, reestructura (Recomendado)"; Rendimiento "Arranco yo el emulador".
- L2 — Audit findings (engram heavy/functional-audit-2026-12): routine screen stray `\` at ~L438/L469 and undefined `exerciseId` block ~L443 of app/routines/[routineId].tsx; `confirm()` in routines/[routineId].tsx and exercises/[exerciseId].tsx; `Alert.alert` no-op on web in train/session/[sessionId].tsx (delete set, finish); foreign_keys only on first launch (src/db/schema.ts, src/db/migrations.ts); dailySteps.ts requests HC permission on every Home mount; iOS pedometer permission never requested; exercise delete sets status error / hides saveError; medium: BEGIN EXCLUSIVE collisions, saveRoutine on deleted routine, history calendar resets on focus, setMode unhandled rejection; low: duplicated saveError, numeric keyboardType, best marks grouped by name snapshot, static stack titles.
- L3 — Builds: Windows MAX_PATH (260) breaks native CMake from the repo path; release/perf builds run from git worktree `C:/hv` (branch perf/measure) with `-PreactNativeArchitectures=x86_64`, `-Dorg.gradle.jvmargs=-Xmx4096m -XX:MaxMetaspaceSize=1536m`, `SENTRY_DISABLE_AUTO_UPLOAD=true`, debug.keystore copied. Measure script outside repo: `%LOCALAPPDATA%/Temp/heavy-perf/measure.sh <label> "<tab labels>"` (3× cold start via am start -W, then 3 rounds of tab tap + down/up swipe, dumpsys gfxinfo).
- L4 — T0 baseline (6c923cc, release, emulator Medium_Phone Android 17): cold start TotalTime 427 / 384 / 465 ms; 1521 frames, janky 88 (5.79%), p50 18 ms, p90 26 ms, p95 27 ms, p99 34 ms, slow UI thread 15, deadline missed 88. Raw: heavy-perf/baseline/.
- L5 — T1 done: tsc clean, jest 74/74, eslint 0 errors (6 pre-existing require warnings in dailySteps.ts). Home steps now stay null until permission is granted from Ajustes (no prompt on Home).
- L6 — T2 done: src/ui (tokens, contrast, haptics, motion, Text, Screen, PressableScale, Button, IconButton, ListGroup/ListRow, TextField, NumericField, SegmentedControl, Chip, BottomSheet, Skeleton, EmptyState, ErrorState, Toast, SectionHeader, Divider, Surface); theme defaults to dark; Google fonts removed. Orchestrator changes: light accent #C2410C (white text ≥4.5:1), app.json backgroundColor #0B0B0C, expo-font plugin dropped. Legacy theme keys still mapped (remove after T6). Easing functions live in src/ui/motion.ts (reanimated not transformed in jest). Destructive button = danger text on surfaceRaised. API summary: import from '@/src/ui'.
