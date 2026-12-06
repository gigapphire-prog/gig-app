# GIG — Full App Code Handoff (for Cursor)

Context document for working on the GIG marketplace codebase. No secrets are included.

---

## 1. Stack and how it runs

- **Base44 app.** Not a plain Node/Express project.
- Frontend: React 18 + Vite + Tailwind + shadcn/ui (`src/components/ui/*`), routing in `src/App.jsx`,
  design tokens in `src/index.css` + `tailwind.config.js`.
- Backend: Deno HTTP functions at `base44/functions/<name>/entry.ts`. No Express, no `server/` folder,
  no `stripe` npm package (Stripe is called over REST with `fetch`).
- Data: Base44 entities, JSON schemas in `base44/entities/*.jsonc`, accessed with the Base44 SDK.
- Shared server logic: `base44/shared/*.ts`, imported by functions as `../../shared/<file>.ts`.
- Automations: workflows in `base44/workflows/*.jsonc`; email templates in `base44/emails/*.html`.

### Rules that will break the build if ignored
- ESM only. No `require()`, no `module.exports`.
- `cn` comes from `@/lib/utils`; `createPageUrl` from `@/utils`.
- Import each shadcn primitive from its own file (`@/components/ui/label`, not a barrel).
- Entity calls with an options object return a **page** (`{ items, next_cursor, has_more }`), not an array.
- Use `@/…` alias imports, never relative `src/` paths.
- Tailwind classes must be literal strings (no `bg-${color}-500`).
- A page needs a `<Route>` in `src/App.jsx` or it is unreachable.

## 2. Frontend map

### Layouts and shells
- `src/Layout.jsx` — picks a shell by URL prefix: `AppShell` for signed-in areas, `MarketingShell` otherwise.
- `src/components/gig/AppShell.jsx` — sidebar/topbar, role-based nav (customer / worker / admin), notifications, trial banner.
- `src/components/gig/MarketingShell.jsx` — public site header/footer.
- `src/components/ProtectedRoute.jsx` — auth + role guard (`requireType="customer|worker"`, `requireAdmin`).

### Public pages
`Landing`, `HowItWorks`, `Trades`, `BecomeWorker`, `Register`, `Terms`, `Privacy`, `Contact`.

### Customer pages
`CustomerDashboard`, `PostJob`, `Marketplace`, `JobDetail`, `MyJobs`, `Payments`, `Messages`,
`AccountSettings`, `Subscription`, `BookingCalendar`, `Agreements`, `ReportProblem`, `Onboarding`,
`WorkerProfile` (public worker view at `/worker/:id`).

### Worker pages
`WorkerDashboard`, `WorkerProfileEdit`, `Verification`, `AvailableJobs`, `Applications`, `Availability`,
`WorkerSchedule`, `Reliability`, `Earnings`, `AutomotiveCompliance`.

### Admin pages (`src/pages/admin/`)
`AdminDashboard`, `AdminUsers`, `AdminVerifications`, `AdminJobs`, `AdminPayments`, `AdminDisputes`,
`AdminTrades`, `AdminStates`, `AdminComplianceMonitor`, `AdminSettings`, `AdminAgreements`,
`AdminSubscriptions`, `AdminReliability`, `AdminReviews`, `AdminAutoRules`.

### GIG components (`src/components/gig/`)
`JobCard`, `WorkerCard`, `StatusBadge`, `Stars`, `PageHead`, `StatCard`, `EmptyState`, `TradeIcon`,
`StateSelect`, `StateMultiSelect`, `Logo`, `CompliancePanel`, `PermitPanel`, `CustomerPolicyPanel`,
`CredentialExpiry`, `PrivateFiles`, `JobChat`, `ReviewList`, `ReviewDialog`, `ReportReviewDialog`.

Feature folders: `components/automotive/*` (operating regions, credential upload), `components/booking/*`,
`components/dispute/*`, `components/payments/*`, `components/subscription/*`, `components/admin/*`.

### ⚠️ Leftover template files (NOT part of GIG, not routed)
`Home`, `Intro`, `Calendar`, `Tasks`, `Finance`, `Fitness`, `Goals`, `Milestones`, `Reading`, `Travel`,
`Wishlist`, `Trading`, `Betting`, plus their `components/*` folders and matching entities
(`Bet`, `Book`, `Budget`, `Trip`, `Workout`, `Goal`, `Task`, …). Ignore or ask before deleting.

## 3. Backend functions

| Function | Responsibility |
|---|---|
| `browseJobs` | Public job search (approved states/trades only). |
| `browseWorkers` | Public worker search. |
| `claimJob` | Worker claims a job: state + trade + credential + membership gate, writes the Job, creates the Booking. |
| `bookingOps` | Create/accept/decline/reschedule/cancel bookings, availability and overlap checks. |
| `jobWorkflow` | Job lifecycle: permits, start, complete, customer approval, cancel, dispute, review. |
| `paymentOps` | Deposits, refunds, payouts, penalties; admin financial adjustments. |
| `confirmPayment` | Verifies job payment state after redirect. Never grants membership. |
| `create-checkout` | `kind:"subscription"` → Stripe Checkout Session; `kind:"job"` → platform job payment. |
| `stripeWebhook` | Signature-verified Stripe events; the only source of paid membership access. |
| `subscriptionOps` | `status`, `start_trial`, `cancel`, `resume`, sweeps. |
| `complianceOps` | State/trade compliance checks, admin state + trade rule editing. |
| `autoComplianceOps` | Automotive licensing engine: evaluates operating regions × services. |
| `reliabilityOps` | Reliability score events, penalties, restrictions. |
| `reviewOps` | Reviews tied to completed bookings; duplicate prevention. |
| `disputeOps` | Dispute thread, decisions, audit. |
| `adminOps` | Admin user/role management, audits, notifications. |
| `checkUpcomingEvents` | Scheduled reminders (bookings, trials, expiring credentials). |
| `pricingSelfTest` | Leftover internal test harness. Not wired to UI. |

## 4. Shared server modules (`base44/shared/`)

| File | Contents |
|---|---|
| `gig.ts` | Platform settings loader, `notify()` (notification + email), audit log, commission helpers, worker eligibility. |
| `compliance.ts` | State approval + trade rule evaluation, credential checks, `gateJobForWorker`. |
| `automotive.ts` | Operating-region × service licensing evaluation, mobile vs shop rules. |
| `pricing.ts` | Service classification (general labor / licensed / restricted), membership requirement, commission rate. |
| `subscriptions.ts` | Plans, trial rules, `accessFor`, `ensureTrial`, `applyProviderEvent`. |
| `stripe.ts` | Stripe REST helpers, price resolution, signature verification. |
| `payments.ts` | Payment/deposit/refund/payout helpers. |
| `booking.ts` | Slot reservation, overlap and conflict rules. |
| `reliability.ts` | Score math, tier labels, restriction thresholds. |

## 5. Entities (GIG core)

`Job`, `JobApplication`, `JobAttachment`, `Booking`, `Payment`, `Payout`, `Refund`, `Commission`,
`Dispute`, `DisputeMessage`, `Review`, `ReviewReport`, `Penalty`, `ReliabilityEvent`,
`WorkerProfile`, `WorkerCredential`, `WorkerSkill`, `WorkerAvailability`, `WorkerTimeOff`, `ServiceArea`,
`OperatingRegion`, `AutoServiceRule`, `CustomerProfile`, `Subscription`, `PlatformSettings`,
`StateCompliance`, `StateTradeRule`, `TradeCategory`, `Trade`, `VerificationRecord`,
`AgreementAcceptance`, `Notification`, `NotificationPreference`, `Conversation`, `Message`,
`ContactMessage`, `AdminAuditLog`, `User` (built-in).

Every entity carries `rls` rules. Ownership is `created_by_id` / explicit `user_id`/`worker_id`/`customer_id`
fields; admin-only writes on catalog, compliance and financial records. Keep that pattern.

## 6. Business rules already enforced

- **Compliance:** a booking needs an approved state + approved trade rule + the worker's valid credentials;
  jobs needing a permit cannot proceed until the permit is verified. Unverified requirements stay
  `pending_legal_review` — never auto-approve a state or invent a legal requirement.
- **Automotive:** requirements are evaluated per operating region × service × mobile/shop mode, and
  recomputed when a region changes. A missing credential blocks only the affected service.
- **Pricing:** general labor free, 10% commission on completed jobs; licensed services $14.99/mo (customer)
  and $20/mo (worker) after a 3-day trial, 0% commission.
- **Bookings:** one pending reservation per slot with an expiry; no overlapping accepted jobs; no duplicates.
- **Payments:** worker marked paid only after the payout provider confirms; every manual adjustment audited.
- **Reviews:** only after a completed booking; duplicates blocked; reportable and moderatable.

## 7. Design system

- Brand: black dominant (`#080808`), orange highlight (`#FF6B00`), white surfaces.
- Tokens in `src/index.css` (`--background`, `--primary`, `--accent`, …) mapped in `tailwind.config.js`.
- Use token classes: `bg-primary`, `text-brand-ink/55`, `font-display` (Archivo), body Inter.
- Shared utilities: `.container-gig`, `.eyebrow`, `.grid-lines`, `.card-lift`, `.animate-in-up`.
- Components: `PageHead`, `StatCard`, `StatusBadge`, `EmptyState` for consistency.

## 8. Known gaps (do not claim these work)

1. Stripe is in **test mode** and the Stripe account is **not activated** (charges/payouts disabled).
2. The Stripe webhook endpoint currently points at a different app's URL, so paid memberships would not
   activate until it is repointed to `https://gig-app.base44.app/functions/stripeWebhook`.
3. The app is **not published** — no live URL yet.
4. Most states are `pending_legal_review`, so most bookings are intentionally blocked.
5. No-shows, additional work, and local city/county permits are not implemented.
6. Reviews are readable by logged-out users (privacy review needed).
7. `pricingSelfTest` and the template pages listed above are dead weight.

## 9. Prompt for Cursor

> You are working on **GIG**, a Base44 app: React + Vite frontend (`src/`), Deno backend functions
> (`base44/functions/<name>/entry.ts`), shared server logic (`base44/shared/*.ts`), and data in Base44
> entities defined by JSON schemas (`base44/entities/*.jsonc`) accessed through the Base44 SDK.
> There is no Express server and no `stripe` npm package.
>
> Read `src/App.jsx` for routes, `src/components/gig/AppShell.jsx` for navigation, and the relevant
> `base44/functions/*` + `base44/shared/*` files before changing behavior.
>
> Hard constraints:
> - ESM only; no `require`/`module.exports`.
> - `cn` from `@/lib/utils`, `createPageUrl` from `@/utils`; import each shadcn primitive from its own file.
> - Entity `filter`/`list` with an options object returns `{ items }`, not an array.
> - Tailwind classes must be literal strings; use the design tokens, never hardcoded hex in JSX.
> - Every new page needs a `<Route>` in `src/App.jsx` wrapped the same way as existing routes.
> - Preserve the business rules: state/trade compliance gating, permit verification before work,
>   general labor free with 10% commission, licensed plans $14.99/$20 after a 3-day trial,
>   no overlapping or duplicate bookings, workers paid only after provider confirmation.
> - Never auto-approve a state, trade rule or legal requirement, and never fabricate compliance data.
> - Ignore the leftover template pages (Tasks, Finance, Fitness, Travel, Trading, Betting, Reading,
>   Wishlist, Milestones, Calendar, Goals, Home, Intro) — they are not part of GIG.
>
> Task: <describe exactly what you want changed here>.
