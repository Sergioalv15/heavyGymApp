# Play Store readiness

Prepare Heavy (com.heavy.app) for a Google Play release without policy violations. Branch `feat/play-store-readiness`.
Decisions: privacy policy on GitHub Pages of this repo; contact sergioalv961@gmail.com; Sentry enabled in production; developer account not created yet (personal, sergioalv961@gmail.com).

## Specs

- S1 User request: "quedaria dejarla lista para subirla a play store sin riesgo de multas o restricciones por no cumplir con politicas de google play store"
- S2 The release manifest declares only permissions the app uses: no SYSTEM_ALERT_WINDOW, READ_EXTERNAL_STORAGE, WRITE_EXTERNAL_STORAGE.
- S3 Health Connect permission rationale (`androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE`, and `VIEW_PERMISSION_USAGE` on Android 14+) shows the privacy policy.
- S4 Privacy policy is public at a GitHub Pages URL, covers Health Connect steps (including Health Connect limited-use wording), notifications, Sentry crash reports, retention/deletion and contact "sergioalv961@gmail.com"; the app links to it and to that email.
- S5 Sentry runs in production without sending PII; the DSN is supplied at build time.
- S6 A production build produces a signed AAB with a coherent versionCode.
- S7 A Play Console guide lists every form answer (data safety, health apps declaration, Health Connect declaration, content rating, target audience, ads, store assets) and the new personal account closed-testing requirement (12 testers, 14 days).

## Tasks

- T1 S2 — block unused permissions (manifest + app.json), dedupe intent filters — inline
- T2 S3 — Health Connect rationale activity — inline
- T3 S4 — privacy policy + terms, docs/ GitHub Pages, app.json links — inline
- T4 S5 S6 — Sentry config, versioning, release signing — inline
- T5 S7 — Play Console guide (docs/PLAY_STORE.md) — inline
- T6 S2-S7 — lint, typecheck, tests, release bundle + merged manifest check; independent verify (Risk item 5) — inline + gentle-ai-verify

## Log

- L1 "quedaria dejarla lista para subirla a play store sin riesgo de multas o restricciones por no cumplir con politicas de google play store"
- L2 Answers: GitHub Pages del repo; email sergioalv961@gmail.com; Sentry: Sí, activado; "no tengo la cuenta creada, pero se como crearla. Seria el mismo correo de antes: sergioalv961@gmail.com"
- L3 Evidence: lint 0 errors, typecheck clean, jest 241/241; `bundleRelease` (SENTRY_DISABLE_AUTO_UPLOAD=true) OK, EAS keystore signature, targetSdk 36; merged permissions INTERNET, VIBRATE, health.READ_STEPS, ACCESS_NETWORK_STATE, POST_NOTIFICATIONS. gentle-ai-verify: S2-S7 pass; fixes D1 (submit track alpha), D2 (Sentry breadcrumbs + wording), D3 (18+), D4, D5 (fail debug-signed release). Not run: negative path of D5 guard (needs removing credentials.json). Commits a32e341, 78a929b, and the fix commit.
- L4 User moved the policy to the public repo https://github.com/Sergioalv15/heavyGymApp-pages; URLs updated to sergioalv15.github.io/heavyGymApp-pages/*.html (app.json, strings.xml, PLAY_STORE.md). Jest 241/241, bundleRelease OK. Pages not yet enabled on that repo (404 at time of change).
