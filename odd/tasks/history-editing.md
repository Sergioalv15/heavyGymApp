# History editing and session discard — Heavy

Let the user correct or delete finished workouts from the history and discard a workout started by mistake.
Branch `feat/history-editing`, based on `feat/premium-redesign` (9eaa3f7).

## Specs

- S1 — Edit sets of a finished workout: "Peso, reps y RIR de cada serie" — from the history, a completed session's sets can have weight, reps and RIR changed (same validation as the active session).
- S2 — Add/delete sets of a finished workout: "Añadir y borrar series" — add a forgotten set or remove an extra one in a completed session; remaining sets are renumbered.
- S3 — Remove exercises: "Quitar ejercicios del entreno" — remove a whole exercise (and its sets) from a completed session.
- S4 — Edit date/time: "Fecha y hora de inicio/fin" — change the day and the start/end time of a completed session; the end must be after the start.
- S5 — Delete from history: "me gustaria poder modificar los entrenos en el historial y poder borrarlos" — delete a completed session (with its exercises and sets) after a destructive confirmation; history, dashboard and totals stop counting it.
- S6 — One active session: "No poder empezar otra rutina cuando tienes una activa" — starting a routine stays blocked while a session is active (already enforced in `startWorkoutSession` and `train.tsx`; copy must point to finishing or discarding it).
- S7 — Discard active session: "Es dia de piernas y por error inicio el entreno de espalda. Quiero poder descartar el entreno" — an active session can be discarded after confirmation; it is deleted and never appears in the history, and a new routine can be started right away.
- S8 — Checks: `npm run typecheck`, `npm run lint`, `npm run test:ci` green; README features updated.

## Tasks

- T1 — S1-S5, S7 — Repository: allow set add/update/delete on completed sessions, `removeSessionExercise`, `updateSessionTimes`, `deleteWorkoutSession`; real-SQLite repository tests (sql.js dev dependency, CI runs Node 20 without `node:sqlite`) — inline — commit: 9462520, a4df356
- T2 — S1-S5 — UI: history sheet "Editar"/"Eliminar"; session screen edit mode for completed sessions (sets, remove exercise, date/time sheet, delete); also the session-screen "Descartar" of S7 — inline — commit: 1ae9ff8
- T3 — S6, S7 — UI: "Descartar" in the active session screen and the Entrenar resume surface; copy update; session bar refresh via notifyActiveSessionChanged — worker + inline — commit: 8e44e2b
- T4 — S8 — README + full checks + independent verification (Risk item 1: deletes stored user data) — commit: e83558f, 2e5b692

## Log

- L1 — User (original request): "me gustaria poder modificar los entrenos en el historial y poder borrarlos. Por si acaso me equivoco al empezar una rutina"
- L2 — User answers: edit = "Peso, reps y RIR de cada serie", "Añadir y borrar series", "Quitar ejercicios del entreno", "Fecha y hora de inicio/fin". Active session: "No poder empezar otra rutina cuando tienes una activa. Ademas, te pongo un ejemplo: Es dia de piernas y por error inicio el entreno de espalda. Quiero poder descartar el entreno"
- L3 — Decision: date/time edited with text fields (DD/MM/AAAA, HH:MM) instead of adding a native date-picker dependency (would need a native rebuild and is an extra dependency).
- L4 — Evidence (T1): S4 test showed a 75-minute session listed as 74 min — `CAST(julianday diff AS INTEGER)` truncated float error; fixed with ROUND. sql.js wasm build failed under jest-expo, asm build used instead.
- L5 — Evidence (T3): worker found the tab session bar (app/(tabs)/_layout.tsx:22, useActiveSession) only refreshed on focus/tab change, so it kept a session discarded from Entrenar; fixed with notifyActiveSessionChanged().
- L6 — Evidence (T4): `npm run test:ci` coverage threshold (50%) already failed on base 9eaa3f7 (statements 25.56%); now 32.85%. Lint: 0 errors, 6 pre-existing warnings in src/utils/dailySteps.ts.
- L7 — Verification (gentle-ai-verify): data safety confirmed (cascades, guards, confirmations; rejected inputs leave DB byte-identical). S1-S7 pass. Fixed in 2e5b692: F1 ROUND changed list duration (59m59s → 60) → whole minutes from seconds; F2 discard could delete a finished session from stale state → discardActiveSession; F3 "Listo" deep link opened the old day after a date change → router.back(); F6 error copy. Open advisories: F4 sessions crossing midnight cannot be saved; F5 unconfirmed set edits are dropped on "Listo".
