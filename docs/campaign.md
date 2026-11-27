# ADESA Play, Connect & Win — local implementation handoff

Status: implemented locally; production activation and deployment are not authorised. No GitHub push, real reward allocation or campaign email delivery has been performed. Read the verification results below before treating the implementation as event-ready.

## What was built

Public website route `/play/:eventSlug` provides registration, optional unchecked marketing consent, terms/privacy acceptance, game selection, four interactive games, reward selection for performance games, printable vouchers and secure interrupted-session recovery. Only ADESA Energy, Media and Services participate. General gifts remain generic. No customer percentage discounts are offered.

The campaign uses the existing website's Inter font, navy/gold palette and official transparent HQ emblem. Business and game illustrations use existing Lucide icons and custom SVG/CSS. `/public/assets/campaign/wheel-reference.svg` preserves the supplied `/home/semi/Downloads/download.svg` unchanged as a reference. The live wheel is dynamic: every visible wedge contains the actual assigned reward name. The supplied HTML was a conceptual reference only; its obsolete percentage discounts were excluded.

The staff module is in a **separate isolated copy** of HQ–Home at `../Adesa-home`, cloned from `/home/semi/adesa-attendance`. The original operational checkout was not edited. This isolated checkout's origin points to the local source repository. Review and integrate its changes into the actual HQ–Home upstream workflow before any later approved release.

Staff capabilities cover dashboard totals, participants by game/business, prize inventory, redemption rate, paying-customer conversions, multiple events, activation/approval, QR download, editable rules/questions/category weights, prize conditions and fixed values, participants/search/filters, Excel-compatible CSV, consent-only marketing export, voucher lookup/redemption, lead conversion, email previews and audit history. The event editor uses labelled form controls for event details, local date/time pickers, games, reward chances, terms, notifications and trivia questions. Activation and deactivation are explicit actions with a readiness checklist.

## Local demonstration

Prerequisites: PostgreSQL 16 binaries in `/usr/lib/postgresql/16/bin`, Java 21, Maven and Node 22–24. Dependencies were already available for the website and copied from the inspected HQ–Home checkout for the isolated frontend; no new npm package is required.

From the workspace root:

```bash
cd Adesa-home
python3 scripts/campaign-demo.py start
```

Open:

- Public campaign: `http://localhost:3000/play/demo-business-gathering`
- HQ–Home: `http://localhost:5177/events-leads`
- Full-size QR display: `http://localhost:3000/play/demo-business-gathering/qr`
- QR download: `http://localhost:3000/api/campaign/qr?event=demo-business-gathering`

Synthetic staff credentials, local profile only:

- Manager: `admin@campaign.example.test`
- Read-only viewer: `viewer@campaign.example.test`
- Password for both: `Campaign-Demo-Only-2026!`

Use a fresh email ending in `.test`, such as `visitor01@example.test`, and a unique test phone number such as `+2348091110001`. These are synthetic records; do not enter actual attendees' personal data in the demo. The demo event contains twelve sample catalogue entries. Ten are approved for demonstration; the Media/Services grand vouchers remain inactive until an amount is approved. Each sample item starts with twenty units. An awarded synthetic participant (Ada) and an unplayed synthetic lead (Bola) are included on a fresh database.

A participant gets one official attempt across all four games. To try all games, register separate synthetic people in private browser windows or separate browser profiles. A refresh resumes an unfinished attempt. Once a reward has been issued, reloading clears only the browser participant cookie and returns to registration for the next person. Existing email/phone registrations remain blocked and existing rewards remain saved. An explicit recovery link can still retrieve a previous reward. Timed games continue counting while the page is closed. Chance-game rewards are allocated before the animation, so an interrupted spin or scratch remains recoverable.

After playing, find the participant in HQ–Home → Participants. Copy the reward code into Redemption, verify the matching business and record a synthetic transaction such as `DEMO-TXN-001`. Repeat redemption to confirm refusal. Record a paying-customer conversion with a synthetic transaction reference. Review Notifications and Messages; local campaign emails are captured as PREVIEW and never sent.

For cross-device/session recovery, choose “Already registered? Resume your attempt”, supply the original email and phone, then open the captured RECOVERY link from the demo's Messages screen. The link expires after fifteen minutes, works once and rotates the participant session. A restored session continues the existing official attempt. Only one campaign event session is current in a given browser; use recovery when returning to another event.

Stop and inspect:

```bash
python3 scripts/campaign-demo.py status
python3 scripts/campaign-demo.py stop
```

Data, process identifiers and logs live in ignored `Adesa-home/.campaign-demo/`. After stopping, explicitly remove that directory only if you want a fresh demo. The launcher refuses occupied ports and does not terminate unrelated servers. It drops inherited production DB/mail/API settings; the website contact provider gets a dummy key. Backend Flyway has a pre-migration guard that rejects a non-demo DB URL, prod profile or live campaign mail in `campaign-local`.

## Architecture and enforcement

The Next.js same-origin gateway `/api/campaign/*` forwards an allowlist of public operations to Spring Boot. The shared gateway secret remains server-side. Participant credentials are random 256-bit tokens in an HttpOnly, SameSite=Strict cookie, Secure on HTTPS; only SHA-256 hashes persist in PostgreSQL. Staff cookies are never forwarded to the public service. POST requires the website Origin and JSON, payloads are bounded, backend calls have a timeout and responses are not cached.

V21 adds the private `campaign_private` schema with event, prize, participant, attempt, voucher, recovery, staff, audit, message and rate tables. No existing attendance, payments, careers, contracts or asset table is altered. Unique constraints protect event/email, event/phone, participant/attempt and participant/voucher. Email case and phone punctuation/local Nigerian prefixes are normalised before checks.

Each event's row is locked during registration, game mutation and prize allocation. An atomic conditional stock update prevents over-awarding. A single-use voucher and its immutable reward snapshot are committed with the inventory update and email outbox records. Voucher redemption locks the voucher, checks expiry/subsidiary/transaction reference, atomically marks it redeemed and records staff/time/audit. Campaign-specific permissions supplement existing ADMIN authentication; they do not grant operational permissions.

The memory deck and trivia answers remain server-private. The server handles shuffling, scores, move counts, action sequence, mismatch delay and deadlines. Invalid or stale actions cannot submit a fabricated score or deadline. Rate limits apply per endpoint/client and game session. Identity matching protects repeated use of the same normalised email or phone; this is not identity verification against a person using completely different contact details. For a public event, use hosting-level bot controls and monitor registrations as well.

Chance games use category weights 40/25/20/10/5 by default. They are configurable probability weights, not discounts. Each prize has exactly one category. Exhausted categories are excluded and remaining positive weights are renormalised. To keep the wheel readable, one eligible prize per available category is securely selected when an attempt starts; the server then draws the category with the approved weights. That category's displayed prize is awarded. The same draw would result from category selection followed by a uniform prize within that category. Configured monetary amounts are included in the public prize labels and immutable voucher/email snapshot, even when a generic voucher name omits its amount. All shown wheel rewards come from the frozen attempt snapshot. The selected wedge's centre rotates to the fixed top pointer; no second prize draw occurs after spinning.

Memory and trivia map validated performance to GRAND, PREMIUM, REGULAR, CONSULTATION or GIFT. Participants choose among available rewards for their interest. If the earned category has no inventory, the UI discloses available fallback rewards in REGULAR, CONSULTATION, then GIFT order. The earned category remains recorded separately from the allocated reward. If nothing is available, the result is preserved and the participant is told to contact staff; no unavailable prize is fabricated.

The QR encoder runs inside Node, has no new dependency or external QR service, emits SVG with the required quiet zone, and supports event URLs up to 192 UTF-8 bytes. Its matrix was compared with the independently installed Python QR encoder at version 8-L/mask 0. Attribution is in `lib/campaign/QR-LICENSE.txt`. Scan-test the final deployed URL before printing.

Sound is off by default and optional. Timers/listeners/audio resources are cleaned up, mobile memory tiles use a 4×3 layout, scratch uses pointer capture and a keyboard reveal alternative, reduced-motion removes animation, and headings receive focus on journey transitions. Wheel outcomes are also provided as an accessible HTML list. Device/browser visual validation is still required before the event.

## Emails, notifications and reminders

The campaign outbox reuses HQ–Home's existing `MailService` (Zoho API/SMTP according to existing application configuration). Registration, reward/redemption instructions, internal registrations, grand winners, low inventory and expiry reminders are queued. A scheduler concludes timed-out games and queues reminders for unredeemed vouchers within seven days of expiry. Delivery requires **both** `campaign.mail.enabled=true` and `campaign.mail.live-approved=true`, an enabled existing mail transport, a management-approved event, and a non-demo event. Defaults are false. Demo events are excluded even if those flags change.

Mail delivery is not falsely marked successful before sending. A claimed message is marked REVIEW before the external call; success becomes DELIVERED. Ambiguous failures remain REVIEW for manual reconciliation against the provider before any resend, avoiding duplicate automatic sends. Operational monitoring must flag REVIEW rows. No post-event marketing sender was added; the consent-only export provides the allowed audience for a separately approved marketing process.

## Files and modules changed

Website:

- `app/play/[slug]/page.jsx`: public campaign entry and no-index/referrer metadata.
- `components/campaign/Campaign.jsx`, `campaign.css`: registration, selection, wheel, scratch, memory, quiz, choices and voucher.
- `app/api/campaign/[...path]/route.js`, `lib/campaign/gateway.mjs`: secure public backend gateway.
- `app/api/campaign/qr/route.js`, `lib/campaign/qr.mjs`, `QR-LICENSE.txt`: local downloadable QR.
- `lib/campaign/wheel.mjs`: testable wheel geometry/label wrapping.
- `app/PageChrome.jsx`, `app/layout.js`: preserve normal site chrome while giving campaign pages a focused header and excluding analytics/recovery-token leakage there.
- `public/assets/campaign/wheel-reference.svg`: supplied reference preserved.
- `tests/campaign/*`: geometry/gateway/QR checks and full-flow browser scenarios.

Isolated HQ–Home:

- `backend/.../campaign/CampaignService.java`: sessions, registration/recovery, game rules, atomic rewards and voucher snapshots.
- `CampaignAdmin.java`, `CampaignCatalogue.java`: event/rule/prize management, reports, exports, conversions, redemption and initial inactive catalogue.
- `CampaignPublicController.java`, `CampaignStaffController.java`, `CampaignAccess.java`, `CampaignErrors.java`: endpoints, permissions and safe errors.
- `CampaignMailDispatcher.java`, `CampaignMaintenance.java`: existing-mail adapter/outbox and lifecycle maintenance.
- `CampaignLocalDemo.java`, `application-campaign-local.yml`: guarded isolated seed/configuration.
- `db/migration/V21__events_leads_campaign.sql`: additive private-schema migration.
- `security/SecurityConfig.java`: only the gateway-protected campaign public endpoints are anonymous/CSRF-exempt; staff operations retain existing authentication and CSRF.
- `frontend/src/pages/campaign/*`, `src/App.tsx`, `components/Layout.tsx`: gated staff module and navigation entry.
- `backend/src/test/.../campaign/*`, frontend campaign tests, `scripts/campaign-sql-check.py`, `scripts/campaign-demo.py`, `.gitignore`: verification and isolated local runner.

## Verification commands

Website:

```bash
node --test --test-isolation=none tests/campaign/core.test.mjs
npm run lint
RESEND_CONTACT_API_KEY=re_local_build_placeholder npx --no-install next build --webpack
node --test --test-isolation=none tests/campaign/gateway-built.test.mjs
```

HQ–Home:

```bash
npm --prefix frontend run build
npm --prefix frontend test -- --maxWorkers=1 src/pages/campaign/EventsLeadPage.test.tsx src/components/Layout.test.tsx
python3 scripts/campaign-sql-check.py
mvn -o -f backend/pom.xml -Dtest='Campaign*Test,PaymentCalendarTest,PaymentSignatureTest,LocalPaymentDemoTest,ProductionSafetyValidatorTest' test
```

Restricted environments may prevent Mockito self-attachment. In that case, add `-DargLine=-javaagent:/absolute/path/to/the/resolved/mockito-core.jar` to Maven; the local cache resolves Mockito 5.24.0. This changes only the test launch, not application behavior.

`CampaignIntegrationTest` uses a disposable PostgreSQL Testcontainer for concurrent allocation, duplicate registration, repeated redemption, hidden state, server timeout and recovery rotation. It skips if Docker is unavailable; a skip is **not** a passed concurrency test. Run on a Docker-enabled computer/CI before release.

With the demo running:

```bash
cd ../Adesa-hq
npx playwright test --config=tests/campaign/playwright.config.mjs
```

The browser suite exercises all four games, refresh recovery, voucher persistence, mobile overflow and cross-origin rejection in Android/iPhone/desktop profiles, and writes screenshots into Playwright's test results. Install Playwright's Chromium and WebKit if they are missing. It consumes demonstration inventory only. Existing website browser tests remain in `tests/e2e`.

## Production approval and deployment checklist

1. Management approves event dates, one-attempt policy, privacy notice/retention period, redemption terms, validity and any gift collection rules.
2. Approve actual quantities, eligibility and fixed monetary values. Media and Services grand amounts remain unapproved until explicitly set. Deactivate an event before editing rules/inventory, then reactivate only after review. Never copy demo approval/inventory to a real event.
3. Review both repositories, integrate the isolated HQ–Home changes into its real upstream branch, run full operational regression and database integration/browser/device tests. Verify migrations against a backup/restored production-like DB and confirm schema ownership/private access.
4. Deploy only after explicit user approval. Take a DB backup first. Apply additive V21 on HQ–Home; keep participation/mail disabled initially. Disable flags to roll back campaign exposure without deleting issued rewards or operational data.
5. Configure backend `campaign.enabled`, a random shared `campaign.gateway-key` of at least 24 characters and existing staff/mail configuration. Website needs `CAMPAIGN_ENABLED=true`, `CAMPAIGN_BACKEND_URL` (HTTPS backend origin), `CAMPAIGN_GATEWAY_KEY` (same server-only value), `CAMPAIGN_PUBLIC_ORIGIN=https://adesahq.com`, and `CAMPAIGN_TRUST_PROXY=true` only on a host that overwrites the forwarded client-IP header. Never use NEXT_PUBLIC for the secret.
6. Confirm gateway reachability, TLS, hosting proxy IP behavior, session-cookie behavior, staff CSRF and permissions. Keep PostgreSQL inaccessible to public clients. Set retention and access procedures for lead exports; document consent and deletion handling.
7. Create a new **non-demo** draft event. Its twelve catalogue templates start inactive/unapproved with zero inventory. Set exact public URL, dates, games, terms version, notification recipient, probabilities, sources and approved trivia. Do not activate it until the approved catalogue and rules are entered.
8. Verify live email with an explicitly approved internal recipient/test event on staging. Test registration, award and expiry templates against the existing provider. Reconcile REVIEW messages. Enable the two campaign mail flags only after delivery approval. Do not send marketing to unconsented participants.
9. Test simultaneous requests for the last prize and repeated voucher redemption; check expiry, session recovery, closed registration and exhausted inventory. Validate performance rewards and pointer alignment. Scan the final QR with Android/iPhone; print only the verified production code.
10. Activate the approved event, monitor inventory/outbox/errors and keep authorised staff available for recovery and exhausted-reward review. No production activation has been performed by this implementation.

## Verification results / limitations

The verified results below distinguish completed checks from pending runtime checks. This environment denies TCP and Unix socket binding and Docker access; therefore a live local server/database journey, physical-device scans, actual email delivery and screenshots cannot be claimed here. Socket-free PostgreSQL migration/constraint tests run against a disposable temporary cluster, not production. The supplied SVG is a design reference, not a fixed image used to pretend that a dynamic wheel is functioning.

### Verified locally (26 November 2026)

- HQ–Home production frontend build: **passed** (TypeScript and Vite).
- Backend compilation and selected tests: **BUILD SUCCESS**, 57 discovered, **52 passed**, zero failures/errors, **5 integration tests skipped** because Docker is unavailable. This includes fourteen new campaign rule/privacy/safety tests, thirty-three existing production-safety checks and five existing recurring-payment checks. Mockito was launched with its explicit Java agent after restricted self-attachment failed.
- New campaign staff UI tests: **3 passed**. Existing navigation plus attendance/assets/media regression rerun: **28 passed across five files**, including those three campaign tests. The first broad parallel frontend run passed 106/110 and timed out on four existing UI tests under load; all affected files passed the one-worker/60-second rerun. The committed test timeout was not relaxed.
- Website gateway/origin/body limits, wheel-pointer geometry and QR checks: **6 passed**. The actual compiled Next gateway also passed **4 adapter tests**, including HttpOnly/Secure cookies, stripping participant credentials from JSON, excluding staff cookies, cross-origin rejection and HTTPS public-origin handling behind an internal HTTP proxy.
- Website ESLint: **passed**. Both repositories pass `git diff --check`.
- PostgreSQL 16 socket-free checks: **passed** for the full V1–V21 migration history, retained operational tables, private schema, duplicate email/phone constraints, single attempt, stock limit, single redemption, excluded business and rate counter. These do not establish concurrent JDBC behavior.
- Website webpack production build: **passed** with campaign public/API/QR routes. The final build includes larger mobile wheel labels, the single-reward wheel case and the configured-public-origin proxy correction.
- Browser journeys/screenshots, physical QR scanning, simultaneous JDBC allocation/redemption and real provider email delivery: **not verified here**. Both TCP and Unix sockets and Docker are unavailable in this execution environment. No campaign server is claimed to be running. Run the demo and browser/integration tests in a normal local terminal before approving the event for production.

QR visibility update: the management dashboard now embeds the QR preview, and the campaign footer links to a dedicated full-size `/play/:slug/qr` display. The QR endpoint supports `inline=1` for display while retaining SVG attachment downloads by default. Campaign management tests (3), core checks (6), inline/download response checks, frontend build, QR-page SWC compilation and scoped ESLint passed. Localhost QR codes cannot be opened by a different phone; configure and verify the published origin before printing event codes.

Event usability update: raw JSON configuration has been replaced with ordinary settings and trivia forms. Selected events load automatically into the editor; Activate/Deactivate actions show approval, stock, question and date requirements, and unsaved changes must be saved before activation. Date/time fields use native pickers with the browser time zone, converting selections to UTC for the backend. On reload after an issued reward, only the participant cookie is cleared; the next registration must still pass the unchanged backend duplicate-email/phone and single-attempt rules. Unfinished games and explicit recovery links preserve recovery. The campaign remains unlisted in main website navigation and sitemap and carries no-index metadata. A QR is a URL, so anyone with that link can open it; scan-only access is not an authentication boundary. Browser journey scenarios were updated for the new refresh behavior; live browser execution remains unavailable in this restricted session.

Verification for the event usability update: HQ–Home TypeScript/Vite build passed; ten editor/management tests passed (including activation, date conversion, unsaved settings and unavailable stock); nine gateway/core tests passed (including browser-only session clearing and cross-origin rejection); website lint and campaign component compilation passed. The running development server build directory was preserved during checks.
