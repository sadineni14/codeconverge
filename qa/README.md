# CodeConverge UI review

## Scope
This branch expands the department site without replacing the student platform or changing server code. Public Home, About, Faculty, Projects, Placements, Research, Events, Magazine, Gallery and Contact pages are separate from the protected student workspace. The existing Auth, Dashboard, Sheets, Problems, Leaderboard, Notices, Courses and Admin screens now share a responsive design system; the existing DSA Roadmap is exposed behind the existing protected route. No faculty profiles, projects, placement claims, event listings, photographs or magazine files have been fabricated. The public sections display honest empty states until approved content is provided.

## Run locally
From `client`:
```sh
npm ci
npm run build
npm run lint
npm run preview -- --host 127.0.0.1 --port 4173
```
In another terminal from the repository root, install Python Playwright using your normal development environment, install Chromium (`python -m playwright install chromium`), and run:
```sh
python qa/check-ui.py
```
Set `APP_URL` to override the local URL and `CHROMIUM_PATH` if using a system Chromium. The test provides synthetic responses for all API requests and synthetic local login state. It does not use production accounts, student records or the real backend. It records heading/route, uncaught runtime errors and document-level overflow for each route and viewport, plus local screenshots in `qa/screens`.

## Before release
- Confirm public content with the department before replacing empty states; avoid posting private student data.
- Verify a student account and an administrator account against a non-production backend, including sign in, student progress, and admin mutation permissions.
- Confirm the Vercel connected repository and preview commit, then refresh a public and protected direct URL on the preview. Do not modify production settings from this branch.
- Check accessibility and real-device interaction, including screen-reader navigation and colors in dark mode.

## Local verification (2027-01-02)
- Production bundle builds successfully with the existing package lock; Vite warns about the JavaScript chunk exceeding 500 kB.
- Oxlint completes without errors; existing React-effect/dependency and other warnings remain.
- Smoke test: 44 role/route/viewport combinations at 360 and 1440 px passed; each rendered a heading, stayed on the expected route, and had no document-level horizontal overflow or uncaught browser errors. Guest redirects, direct reload, mocked sign-in, roadmap topic navigation, mock solve/un-solve persistence and admin tab navigation also passed.
- After restricting the newly visible Export CSV action to admins, the production bundle and lint passed again. `python qa/check-role-theme.py` verified the export button role behavior and dark-mode reload persistence at 390 px.
- Not verified: real-account sign-in, real API writes, production deployment, or department content approval. Fixtures are not real students and are never committed as production data.
