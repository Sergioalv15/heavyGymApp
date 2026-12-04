# Hallmark redesign — Heavy

Full Hallmark redesign (skill `~/.agents/skills/hallmark`, `references/redesign.md` + `flow.md` § App screens) of the Expo/React Native app, adapted from CSS tokens to `src/theme.tsx`.
Branch `feat/hallmark-redesign`, based on `wip/pre-hallmark` (bbdc034). Theme dealt: Sport (3/3, seed heavy-gym-workout-logger-c646·71f03942·2026-12-04·r0).

## Specs

- S1 — Depth: "Full" (keeps content and wiring; changes the system and the composition of each screen).
- S2 — Tone: "Utilitario / técnico".
- S3 — Brand: "Libre" (the whole visual system may be replaced).
- S4 — Start clean: "Empecemos en limpio" → user chose "Commit en una rama WIP" (done: wip/pre-hallmark bbdc034).
- S5 — Keep wiring (redesign.md § What a redesign keeps): every route, handler, data call, `testID`, `accessibility*` prop and the Spanish copy stay; no file/route deleted; no test edited to pass.
- S6 — Hallmark Floor, translated to RN: every colour and font through theme tokens; no uppercase+tracked labels (labels sentence case, untracked); no emoji icons; no card inside a card; focus/pressed states on every control; reduced-motion respected; no invented figures.
- S7 — Sport material: cool concrete paper, blue-black ink, Saira Condensed 800 uppercase display + figures, Albert Sans body, JetBrains Mono for times/live numbers, two rule weights (hair 1px / bar 2px) instead of boxed cards, 4px radius, volt as the only accent and only as a fill under ink (<5% of a screen). Dark mode kept (ThemeToggle exists): ink ground, paper text, same volt.
- S8 — Project checks pass after the redesign: `npx tsc --noEmit` (except the pre-existing error at app/routines/[routineId].tsx:356 unless fixed separately), `npx jest`, `npx expo export --platform web` and `--platform android`.

## Tasks

- T1 — S1-S3, S5-S8 — System: fonts (expo-font + Google fonts), theme tokens light/dark, AppUi primitives, tab bar + stack chrome, ThemeToggle, ErrorBoundary — inline — commit: 2fd732d
- T2 — S1, S5-S7 — Screens: Inicio `app/(tabs)/index.tsx`, Ajustes `app/settings.tsx` — commit: (this commit)
- T3 — S1, S5-S7 — Screens: Ejercicios `app/(tabs)/exercises/index.tsx`, `app/exercises/browser.tsx`, `app/exercises/[exerciseId].tsx` — commit: (feat(ui): redesign Ejercicios)
- T4 — S1, S5-S7 — Screens: Rutinas `app/(tabs)/routines.tsx`, `app/routines/[routineId].tsx` — commit: (feat(ui): redesign Rutinas)
- T5 — S1, S5-S7 — Screens: Entrenar `app/(tabs)/train.tsx`, `app/train/session/[sessionId].tsx` — commit: (feat(ui): redesign Entrenar)
- T6 — S1, S5-S7 — Screens: Historial `app/(tabs)/history/index.tsx`, `app/history/[sessionId].tsx` (redirect only, unchanged) — commit: (feat(ui): redesign Historial)
- T7 — S8 — Verification: checks + web render sweep — gentle-ai-verify PASS (tsc only pre-existing error, jest 53, eslint no new, web+android export); runtime render not run — commit: (perf(fonts))

## Log

- L1 — User: "puedes cambiar el diseño de la app con la skill de hallmark?" then "https://github.com/nutlope/hallmark".
- L2 — Answers: Profundidad "Full"; Tono "Utilitario / técnico"; Marca "Libre"; Árbol git "Empecemos en limpio y me gustaria que me delegaras algun agente para una tarea especifica en cuanto al funcionamiento de una parte de la app"; Limpiar árbol "Commit en una rama WIP"; Tarea agente "Todo".
- L4 — T1 system tokens live in `src/theme.tsx`: `theme.type.{display,title,figure,body,bodyStrong,label,mono,button}`, `theme.fonts.{display,body,bodyMedium,mono}`, `theme.rules.{hair,bar}`, colors add `ink,onInk,rule,ruleStrong,accentDeep,focus`; `primary` is volt (fill only, text on it is `onPrimary`). Screens T2-T6 go to parallel gentle-ai-worker writers with disjoint surfaces.
- L3 — Functional audit of the whole app delegated read-only to gentle-ai-explore (task mx8y7a75-2-7f26); separate from this redesign.
