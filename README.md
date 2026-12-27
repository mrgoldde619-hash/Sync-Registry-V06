# Sync Registry™ V0.4 — Master Registration Dashboard

A Next.js / TypeScript alpha for the music-rights verification layer, not a music marketplace. One Truth Logic™ is the shared preliminary rules engine for the Creator and Supervisor portals.

## Quick start (no database or API accounts)
1. Install Node.js 24 LTS.
2. In the directory containing `package.json`, run:
   ```bash
   npm ci
   npm test
   npm run build
   npm run dev
   ```
3. Visit http://localhost:3000 and open Creator Portal. A sample workspace is saved only in your browser. Reset demo is in the sidebar. Supervisor Portal shows only the explicitly shared, review-ready sample. Do not use real confidential information. There is no external call or submission.

## Deploy on GitHub and Vercel (recommended: fresh private repo)
1. Unzip the delivery. Create a **new private GitHub repository**, e.g. `sync-registry-v04`. Upload the contents, **not the zip** and not a containing folder. The repository root must contain `app/`, `components/`, `lib/`, `db/`, `tests/`, `package.json`, `package-lock.json`, and `README.md`. Use GitHub Desktop or Git if folder upload is inconvenient.
2. Do not merge these files over the old V0.3 source: that would leave its unauthenticated APIs deployed. If reusing your private repository, commit a full tree replacement on a new branch (retain V0.3 history; remove retired paths), then connect that branch to a separate Vercel project.
3. On Vercel choose Add New / Project, import the private repository, select Next.js, and leave Root Directory at the project root. Node 24.x is specified in package.json. Keep the normal install and build commands (npm ci and npm run build). No environment variables are required for demo.
4. Deploy. Open the generated URL, test Creator and Supervisor portals and inspect the build logs.
5. Do not use the existing production domain or real artist data until the pilot is secured and reviewed.

Official Vercel deployment reference:
- https://vercel.com/docs/git
- https://vercel.com/docs/functions/runtimes/node-js/node-js-versions

## Optional private pilot (single workspace, not multi-tenant)
- Provision a separate PostgreSQL database with TLS. Run **db/v04.sql** using its SQL editor. This creates one versioned JSONB workspace table and does not modify older V0.3 tables. The legacy schema is retained for reference only; there is no automatic V0.3 migration.
- Set the following *server-only* Vercel environment variables, each scoped to the appropriate environment. Use separate databases and access keys for preview and production. Do not commit secrets to GitHub.
  - DATABASE_URL: TLS-capable Postgres connection URL.
  - SESSION_SECRET: at least 32 random characters.
  - CREATOR_ACCESS_KEY: at least 24 random characters.
  - SUPERVISOR_ACCESS_KEY: a different key, at least 24 random characters.
- Generate unique keys locally with `openssl rand -hex 32` (run separately for each). Do not reuse keys.
- Redeploy. The app automatically uses the configured pilot mode only when all variables are valid. The creator and supervisor each use their respective access key; the server validates keys, signs role-bound expiring HTTP-only cookies, checks request origin and limits writes to the creator. Supervisor reads receive only explicitly shared review-ready track metadata, never the profile, claims or registration records. Postgres uses row locking and a revision counter to reject stale saves.
- This is a single-workspace pilot: no artist self-signup, email verification, MFA, password reset, identity provider, tenant isolation or enterprise SSO. Restrict deployment access at Vercel, use synthetic data, and introduce production auth and rate limits before inviting real users. A live Postgres/Vercel account was not provided for the build.
- `db/schema.sql` is the historic V0.3 schema, not used by V0.4. Existing data needs an explicit, tested migration before adoption.

## Functionality
- Master artist identity: stage/legal name, contact email, IPI/CAE, publisher, label, artist profile URL.
- Catalog: create/edit, recording/family metadata, ISRC validation and duplicate detection, atomic CSV import (title and artist headers, up to 200 rows), master/publishing ownership claims, self-reported registration/evidence indicators.
- One Truth Logic preliminary review: fixed precision ownership totals, duplicate claims, missing reports, conflict flags. Checks return REVIEW-READY (internal status READY_FOR_REVIEW), PARTIAL_CLEARANCE or NOT_CLEARED. **Clear for Use is reserved for independent validation of authority and use-specific licensing rights. It is never issued by this alpha.**
- Review queue and verification ledger (recent workflow activity, not tamper-proof).
- Sync-Ready Cart: private review package, not a real clearance certification. Explicit sharing with the supervisor is a separate action; editing claims/metadata or identity revokes review and sharing. Supervisor can search shared title, artist, mood, genre, tempo and ISRC. No music playback or external catalog scraping.
- Universal Registration Hub: ASCAP, The MLC, SoundExchange, Pandora AMP, Harry Fox Agency, Music Reports and Luminate. Prepare/download JSON worksheets; artist profile-only flow for Pandora AMP. Destinations have indicative, not officially certified field checklists. All are disabled for transmission. Worksheets preserve dated snapshots and include relevant entered ownership claims; regenerate when source records change.

## Registration state model
| State | Meaning |
|---|---|
| SIMULATED | Local test only, not a submission |
| PREPARED | Internal draft worksheet, may have missing fields; not an official recipient format |
| SUBMITTED | User manually reports an external submission and provides its reference. Not verified by Sync Registry. Only allowed from a complete local draft. |
| EXTERNALLY_CONFIRMED | Reserved for independently obtained authorized connector evidence. Not reachable in V0.4. |

`lib/adapters.ts` defines contracts for account authorization, idempotency, submission receipt and independent confirmation. All seven destinations resolve to disabled adapters. No API access, sponsorship, partnerships, recipient acceptance, account creation, royalties or clearance are claimed. No vendor endpoints or credentials are embedded. Pandora AMP and Luminate are not interchangeable with royalty rights registrations.

## Technical notes
`lib/registry.ts` contains shared state transitions and field preparation; `lib/oneTruthLogic.ts` contains typed preliminary checks. The V0.3 error where a mapped claim became a general string instead of the master/publishing union is removed: typed Claim construction now validates the discriminator before evaluation. The old unauthenticated track, evidence, review and cart routes are deliberately retired in favor of a role-scoped workspace command API. Historical review and evidence-metadata stubs are replaced by the preliminary review queue and self-reported indicators; actual document uploads, reviewer adjudication and chain-of-title are not implemented.

## Tests
```bash
npm test
npm run typecheck
npm run build
```
Unit tests cover ownership checks, decimal splits, registration state boundaries, all seven disabled adapters, self-reported receipts, private catalog visibility, editing invalidation, signed sessions and CSV import. See TEST-RESULTS.md for executed results and limitations.

## Next steps
1. Multi-tenant auth with managed identity, user signup/consent, organization RBAC and rate limiting.
2. Private evidence storage/scanning, source provenance and chain-of-title, adjudication and auditable verification events.
3. Obtain each destination's written data access/registration authorization and confirmed schema; implement separate tested adapters with consent, retry/idempotency, verified receipts and reconciliation.
4. Translate the original authoritative One Truth Logic technical manual into versioned rules; independently validate use-specific clearance.
5. Migrate V0.3 data with backup, verification, and rollback. Test Postgres persistence, tenant isolation and Vercel preview under controlled synthetic data before commercial launch.
