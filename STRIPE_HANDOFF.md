# GIG — Stripe Integration Handoff

Paste this file (or the "Prompt for Cursor" section at the bottom) into Cursor.

---

## 1. What this app is

GIG is a US skilled-labor marketplace (customers post jobs, workers claim them) with state/trade
compliance gating. It is a **Base44 app**:

- Frontend: React + Vite + Tailwind + shadcn/ui, routes in `src/App.jsx`.
- Backend: Deno HTTP functions in `base44/functions/<name>/entry.ts`, shared logic in `base44/shared/*.ts`.
- Data: Base44 entities (JSON schemas in `base44/entities/*.jsonc`), accessed via the Base44 SDK
  (`base44.entities.X`, `base44.asServiceRole.entities.X`).
- There is **no Express server and no `stripe` npm package**. Stripe is called over REST with `fetch`
  from the Deno functions.

## 2. Pricing model (do not change without approval)

| Plan | Who | Price | Commission |
|---|---|---|---|
| General labor | workers + customers | **$0** (no subscription at all) | GIG takes **10%** of completed job value |
| Licensed Services | customers | **$14.99 / month**, 3-day free trial | 0% GIG commission |
| Licensed Professional | workers | **$20 / month**, 3-day free trial | 0% GIG commission |

Rules that are already implemented and must stay true:

- General labor (posting, browsing, booking) never requires a membership.
- Licensed access requires an active trial or paid membership; cancelling/expiry/payment failure
  removes **only** licensed access. Accounts and history are always kept.
- Worker and customer memberships are **independent**. One account can hold both; neither unlocks the other.
- One free trial per person, matched by user id **and** by email.
- Never charge before a trial ends; trial cancellation must be possible with no charge.

## 3. Stripe account state (as of this handoff)

- Mode: **TEST** (`sk_test_…`). Account `acct_1UiAlaLdxzXtRdDn`, country US.
- `charges_enabled: false`, `payouts_enabled: false`, `details_submitted: false`
  → the Stripe account is **not activated**, so live charges are impossible today.
- Product: `GIG Membership` (`prod_Vjehv4beUboYnQ`).
- Active prices:
  - `price_1UjSIDLdxzXtRdDn597I2i1b` — $20.00 / month
  - `price_1UiBO9LdxzXtRdDnpjeCoPUY` — $14.99 / month
- The code does **not** hardcode price IDs. It resolves prices by **lookup key**:
  - `gig_membership_monthly` → customer plan ($14.99)
  - `gig_worker_licensed_monthly` → worker plan ($20)
  If the amount in `PlatformSettings` changes, `membershipPrice()` creates a new price with
  `transfer_lookup_key: true` and archives the old one automatically.
- Env vars used (names only — values live in Base44 secrets):
  `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`, `BASE44_APP_ID`.
- Test card: `4242 4242 4242 4242`, any future expiry, any CVC.

## 4. File map

### Frontend
| File | Role |
|---|---|
| `src/lib/checkout.js` | `launchCheckout(createSession)` — opens a top-level checkout tab synchronously (builder preview runs in an iframe, so popup blockers need this), then navigates. |
| `src/lib/subscription.js` | `useSubscription()` hook (calls `subscriptionOps` action `status`), `FALLBACK_ACCESS`, `countdown()`. |
| `src/pages/Subscription.jsx` | Membership page: start trial, checkout, cancel, reactivate, billing history. |
| `src/components/subscription/TrialBanner.jsx`, `SubscriptionGate.jsx`, `BillingHistory.jsx` | Trial banner, licensed-feature gate, payment history. |
| `src/pages/PostJob.jsx` | Job posting; shows membership requirement for licensed services and 10% commission for general labor. |
| `src/pages/WorkerProfileEdit.jsx`, `src/pages/AvailableJobs.jsx` | Show worker membership state and licensed-access gating. |

### Backend functions
| Function | Role |
|---|---|
| `create-checkout` | Two modes. `kind: "subscription"` → real Stripe Checkout Session in `mode: "subscription"`. `kind: "job"` → platform job payment flow (`base44.asServiceRole.payments.createCheckout`). |
| `stripeWebhook` | **The only authoritative source of paid access.** Verifies the Stripe signature, then grants/updates memberships. |
| `subscriptionOps` | Actions: `status`, `start_trial`, `cancel`, `resume`, and the scheduled sweep helpers. |
| `confirmPayment` | Confirms job payment state after redirect (never grants membership). |
| `paymentOps`, `bookingOps`, `claimJob` | Enforce membership for licensed work at claim/pay time. |

### Shared server modules
| File | Role |
|---|---|
| `base44/shared/stripe.ts` | `stripeRequest()` (REST + `Idempotency-Key`), `membershipPrice()`, `findOrCreateCustomer()`, `getSubscription()`, `verifyStripeSignature()` (HMAC SHA-256 of `timestamp.payload`). |
| `base44/shared/subscriptions.ts` | `planFor()`, `priceFor()`, `accessFor()`, `ensureTrial()` (one trial per user/email), `applyProviderEvent()` (idempotent grant/update), `syncProfile()`. |
| `base44/shared/pricing.ts` | `serviceClassFor()` (general_labor vs licensed), `requiresMembership()`, `membershipCheck()`, `commissionRateForClass()` (10% general labor, 0% licensed). |
| `base44/shared/gig.ts` | `notify()`, settings loader, audit log, commission helpers. |

## 5. Flow (subscription)

```
User clicks "Start membership"
  → frontend launchCheckout(() => invoke('create-checkout', { kind:'subscription', owner_type }))
  → create-checkout:
       - requires a signed-in user
       - requires X-Base44-App-Url header (success/cancel URLs are built from it, never from Host/Origin)
       - refuses if a plan for that role is already active, or a checkout is already pending
       - membershipPrice(settings, ownerType)  → server-owned price
       - findOrCreateCustomer(email)           → Stripe customer
       - creates Checkout Session (metadata: base44_app_id, gig_user_id, gig_owner_type;
         same metadata copied onto subscription_data; trial_end if a trial is running)
       - writes a Payment row with status "pending" and checkout_id BEFORE redirecting
  → Stripe hosted page (test card)
  → stripeWebhook: checkout.session.completed / async_payment_succeeded
       - skips metadata.base44_test_checkout === "true"
       - requires payment_status ∈ {paid, no_payment_required}
       - finds the Payment row by checkout_id → resolves user + ownerType
       - applyProviderEvent(status active, periodEnd from Stripe subscription)
       - marks Payment succeeded, mirrors status onto WorkerProfile/CustomerProfile
  → renewal / failure / cancel: invoice.paid, invoice.payment_failed,
    customer.subscription.updated/deleted → syncStripeSubscription()
```

## 6. Webhook configuration

- Correct URL for this app: **`https://gig-app.base44.app/functions/stripeWebhook`**
- Events the handler implements (7):
  `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
  `invoice.paid`, `invoice.payment_succeeded`, `invoice.payment_failed`,
  `customer.subscription.updated`, `customer.subscription.deleted`.
- Signature is verified against `STRIPE_WEBHOOK_SECRET`; invalid signatures return 400.
- ⚠️ **Current problem:** the registered endpoint points at
  `https://momentum-app-copy-copy-ab7092a9.base44.app/functions/stripeWebhook` — a different app.
  Until it points at `gig-app.base44.app`, payments here will be charged but **no membership will
  activate**. Fix by PATCHing the endpoint's `url` in place (keeps the existing signing secret valid).
  Do **not** delete and re-create it unless the old app is abandoned: a new endpoint returns a new
  signing secret, and `STRIPE_WEBHOOK_SECRET` is create-only in Base44.

## 7. Security rules the code already follows (keep them)

- Prices/amounts are resolved **server-side** from `PlatformSettings`; the browser only sends
  `owner_type` and a job id.
- Only a signature-verified webhook with confirmed payment may grant access. Success URLs and
  `confirmPayment` never grant membership.
- Payment row is persisted before redirect, so a forged success URL has nothing to attach to.
- Duplicate guard: 409 when a role already has an active plan or an open checkout.
- Never store card data; Stripe Checkout handles all card input.
- Checkout must render top-level, never in an iframe (see `src/lib/checkout.js`).
- Ignore `checkout.session.completed` / `async_payment_succeeded` when
  `metadata.base44_test_checkout === "true"` (Base44 merchant self-test).

## 8. Entities touched

- `Subscription` — one row per role per user: `owner_type`, `status`
  (`trialing|active|past_due|cancelled|promo`), `trial_started_at`, `trial_ends_at`, `trial_used`,
  `current_period_end`, `cancel_at_period_end`, `stripe_customer_id`, `stripe_subscription_id`.
  Writes are admin/service-role only.
- `Payment` — `purchase_type: "subscription"`, `checkout_id`, `amount`, `status`, `paid_at`.
- `PlatformSettings` — `worker_license_price` (20), `subscription_price` (14.99), `trial_days` (3),
  `general_labor_commission_rate` (10), `licensed_commission_rate` (0), `subscriptions_enabled`.
- `WorkerProfile.subscription_status` / `CustomerProfile.subscription_status` — display mirror only,
  never the source of truth.

## 9. Open items

1. Repoint the webhook to `https://gig-app.base44.app/functions/stripeWebhook`.
2. Activate the Stripe account (details submitted, charges + payouts enabled).
3. App is **not published** yet — no live URL exists until it is published.
4. Switch to live keys last, from Dashboard → Integrations → Stripe card
   ("Add your live API keys from Stripe" / "Activate live payments").
5. Run one real end-to-end test in test mode: start trial → upgrade → pay with 4242 → confirm
   `Subscription.status === "active"` and `Payment.status === "succeeded"`.
6. Optional hardening: a per-user idempotency guard on `stripeWebhook` retries (Stripe retries
   events); the current grant path is already idempotent via the `Payment.status === "succeeded"` check.

## 10. Prompt for Cursor

> You are working on GIG, a Base44 app (React + Vite frontend, Deno backend functions in
> `base44/functions/*/entry.ts`, shared helpers in `base44/shared/*.ts`, data in Base44 entities via
> the Base44 SDK). Stripe is called over REST with `fetch` — there is no `stripe` npm package and no
> Express server.
>
> The Stripe integration already exists: `create-checkout` creates subscription Checkout Sessions,
> `stripeWebhook` is the only place that grants paid access, `base44/shared/stripe.ts` holds the REST
> helpers and signature verification, `base44/shared/subscriptions.ts` holds trial/access/grant logic.
> Pricing: general labor free with 10% commission; licensed services $14.99/mo (customer) and
> $20/mo (worker) after a 3-day trial; no commission on licensed work.
>
> Constraints you must respect:
> - Never trust the browser for prices, amounts or entitlements — resolve them server-side.
> - Only a signature-verified webhook with confirmed payment may grant access.
> - Keep the existing behavior: independent worker/customer plans, one trial per user and email,
>   no charge before trial end, general labor access preserved on cancellation.
> - Build success/cancel URLs from the `X-Base44-App-Url` request header, never from `Host`/`Origin`.
> - Skip events whose metadata has `base44_test_checkout === "true"`.
> - Do not change pricing, commission rules or entity schemas without asking.
>
> Task: <describe exactly what you want changed here>.
