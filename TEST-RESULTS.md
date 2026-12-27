# V0.4 verification report — December 27, 2026

## Executed
- Node 24.24.0, npm 11.21.3, Next.js 15.5.31.
- npm install: passed (lockfile included).
- npm test: 13/13 passed.
- npm run build: passed (optimized production compilation, type validation, route generation).
- npm run typecheck: passed after production build.
- npm start: passed (local production server ready).
- Headless Chromium browser test against production build: passed. Tested initial sample dashboard, identity update, track creation, master/publishing claims, preliminary verification, explicit supervisor sharing, seven simulated and seven prepared registrations, worksheet download, role-scoped API rejection while unauthenticated, supervisor filtering, browser reload persistence, no page errors and 390px mobile viewport without page-level overflow. Desktop and mobile layouts inspected visually. Tables use horizontal scrolling on narrow screens.
- No external music-rights APIs were contacted or registrations transmitted.

## Remaining scope
No live PostgreSQL server or Vercel account was available; pilot database persistence, live authentication/deployment, independently verified claims, official submission formats, external confirmation, full tenant isolation, evidence file upload and use-specific legal clearance are untested/not implemented as indicated in README. Browser demo is fully local. No security audit or production readiness certification.

## Reproduce
Run npm ci, npm test, npm run build, npm run typecheck and npm start. Open /creator and /supervisor. Use a synthetic workspace only.
