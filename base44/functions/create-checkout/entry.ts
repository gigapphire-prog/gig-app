// Checkout — subscriptions are real Stripe subscriptions; job payments keep the platform flow.
// Provided by the platform. Prices are always resolved server-side, never from the browser.
import { createClientFromRequest } from "npm:@base44/sdk@0.8.54";
import { membershipPrice, findOrCreateCustomer, stripeRequest } from "../../shared/stripe.ts";
import { serviceClassFor, requiresMembership, membershipCheck, commissionRateForClass } from "../../shared/pricing.ts";

const arr = (value) => (Array.isArray(value) ? value : (value?.items || []));

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }
  const base44 = createClientFromRequest(req);
  const body = await req.json().catch(() => ({}));

  // ===== APP-SPECIFIC: membership subscriptions through Stripe =====
  const kind = body.kind === "subscription" ? "subscription" : "job";

  if (kind === "subscription") {
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: "Sign in to start a membership" }, { status: 401 });

    const appUrl = req.headers.get("x-base44-app-url");
    if (!appUrl) {
      console.error("create-checkout: missing X-Base44-App-Url header");
      return Response.json({ error: "Checkout is unavailable right now" }, { status: 500 });
    }

    // A mixed account can buy either plan; each one is granted separately.
    const ownerType = ["worker", "customer"].includes(body.owner_type)
      ? body.owner_type
      : (user.account_type === "worker" ? "worker" : "customer");
    if (ownerType === "worker") {
      const worker = arr(await base44.asServiceRole.entities.WorkerProfile.filter({ user_id: user.id }))[0];
      if (!worker) return Response.json({ error: "Create a worker profile first" }, { status: 400 });
      if (worker.account_status === "suspended") return Response.json({ error: "Your worker account is suspended" }, { status: 403 });
    } else {
      const customer = arr(await base44.asServiceRole.entities.CustomerProfile.filter({ user_id: user.id }))[0];
      if (!customer) return Response.json({ error: "Finish your customer profile first" }, { status: 400 });
    }

    const settings = arr(await base44.asServiceRole.entities.PlatformSettings.list("-created_date", 1))[0] || {};
    if (settings.subscriptions_enabled === false) {
      return Response.json({ error: "Subscriptions are currently disabled" }, { status: 400 });
    }

    const subscriptions = arr(await base44.asServiceRole.entities.Subscription.filter({ user_id: user.id }));
    const alreadyPaid = subscriptions.find((s) => ["active", "promo"].includes(s.status)
      && (s.owner_type || "customer") === ownerType
      && !s.cancel_at_period_end
      && (!s.current_period_end || new Date(s.current_period_end) > new Date()));
    if (alreadyPaid) return Response.json({ error: "You already have an active membership" }, { status: 409 });

    // Never open a second checkout while one is still open for this person.
    const openCheckouts = arr(await base44.asServiceRole.entities.Payment.filter({
      customer_id: user.id,
      purchase_type: "subscription",
      status: { $in: ["pending", "processing"] },
    }));
    if (openCheckouts.length) {
      return Response.json({ error: "You already have a membership checkout in progress. Finish it before starting another." }, { status: 409 });
    }

    try {
      const price = await membershipPrice(settings, ownerType);
      const customer = await findOrCreateCustomer({ email: user.email, name: user.full_name, userId: user.id });
      const metadata = {
        base44_app_id: Deno.env.get("BASE44_APP_ID") || "",
        gig_user_id: user.id,
        gig_owner_type: ownerType,
      };
      // A running free trial keeps its remaining days; Stripe collects the card now and charges at trial end.
      const trial = subscriptions.find((s) => s.status === "trialing"
        && (s.owner_type || "customer") === ownerType
        && s.trial_ends_at
        && new Date(s.trial_ends_at).getTime() - Date.now() > 48 * 3600 * 1000);

      const session = await stripeRequest("/checkout/sessions", {
        method: "POST",
        params: {
          mode: "subscription",
          customer: customer.id,
          line_items: [{ price: price.id, quantity: 1 }],
          success_url: `${appUrl}/subscription?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
          cancel_url: `${appUrl}/subscription?checkout=cancelled`,
          client_reference_id: user.id,
          metadata,
          subscription_data: {
            metadata,
            ...(trial ? { trial_end: Math.floor(new Date(trial.trial_ends_at).getTime() / 1000) } : {}),
          },
        },
        idempotencyKey: `gig_checkout_${user.id}_${Math.floor(Date.now() / 120000)}`,
      });

      // Saved before the redirect: only this checkout can grant the membership.
      await base44.asServiceRole.entities.Payment.create({
        purchase_type: "subscription",
        job_id: "",
        job_title: price.nickname || "GIG membership",
        customer_id: user.id,
        customer_email: user.email,
        worker_id: ownerType === "worker" ? user.id : "",
        worker_email: ownerType === "worker" ? user.email : "",
        amount: Number(price.unit_amount) / 100,
        status: "pending",
        checkout_id: session.id,
        description: ownerType === "worker" ? "Worker Licensed Professional membership" : "Customer Licensed Services membership",
      });

      return Response.json({ url: session.url, redirectUrl: session.url, checkoutId: session.id });
    } catch (err) {
      console.error("create-checkout: stripe subscription session failed", err?.message);
      return Response.json({ error: err?.message || "Could not start checkout" }, { status: 502 });
    }
  }

  // ===== APP-SPECIFIC: job payments =====
  const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
  if (!user) return Response.json({ error: "Sign in to pay for this job" }, { status: 401 });

  let items = [];
  let success_path = "/dashboard";
  let pending = null;

  const jobId = String(body.job_id ?? "");
  const job = await base44.asServiceRole.entities.Job.get(jobId)
    .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
  if (!job) return Response.json({ error: "Job not found" }, { status: 404 });
  // Only the customer on the job (or an admin) may start its payment.
  if (job.customer_id !== user.id && user.role !== "admin") {
    return Response.json({ error: "Only the customer on this job can pay for it" }, { status: 403 });
  }
  if (job.payment_status === "paid") return Response.json({ error: "This job is already paid" }, { status: 409 });
  if (!job.assigned_worker_id) {
    return Response.json({ error: "A worker must be assigned before the job can be paid" }, { status: 400 });
  }
  const amount = Number(job.quoted_amount || job.budget || 0);
  if (!amount || amount < 0.5) return Response.json({ error: "This job has no payable amount" }, { status: 400 });

  // A deposit already collected for this job is credited against the final balance,
  // so the customer is never charged twice for the same work.
  const depositRows = arr(await base44.asServiceRole.entities.Payment.filter({
    job_id: job.id,
    purchase_type: "deposit",
    status: "succeeded",
  }));
  const depositCredit = Math.round(depositRows.reduce(
    (sum, p) => sum + Math.max(0, Number(p.amount || 0) - Number(p.refunded_amount || 0)), 0) * 100) / 100;
  const balance = Math.round((amount - depositCredit) * 100) / 100;
  if (balance < 0.5) {
    return Response.json({
      error: `The $${depositCredit.toFixed(2)} deposit already covers this job, so no further payment is due.`,
    }, { status: 409 });
  }
  const settingsRows = await base44.asServiceRole.entities.PlatformSettings.list("-created_date", 1);
  const settings = arr(settingsRows)[0] || {};
  // Licensed work is covered by the customer membership; general labor carries GIG's commission.
  const serviceClass = await serviceClassFor(base44, job.trade);
  if (requiresMembership(serviceClass)) {
    const check = await membershipCheck(base44, job.customer_id, "customer", settings);
    if (!check.allowed) return Response.json({ error: check.message, membership_required: true }, { status: 403 });
  }
  const rate = Number(job.commission_rate ?? commissionRateForClass(settings, serviceClass));
  const commission = Number(job.commission_amount ?? Math.round(amount * (rate / 100) * 100) / 100);
  items = [{ name: `GIG job: ${job.title}`, amount: Math.round(balance * 100), quantity: 1 }];
  success_path = `/jobs/${job.id}?payment=success`;
  pending = {
    purchase_type: "job",
    job_id: job.id,
    job_title: job.title,
    customer_id: job.customer_id,
    customer_email: job.customer_email,
    worker_id: job.assigned_worker_id || "",
    worker_email: job.assigned_worker_email || "",
    amount: balance,
    commission_rate: rate,
    commission_amount: commission,
    worker_earnings: Number(job.worker_earnings ?? Math.round((amount - commission) * 100) / 100),
    status: "pending",
    description: `GIG job payment: ${job.title}`,
  };
  // ===== END APP-SPECIFIC =====

  try {
    const checkout = await base44.asServiceRole.payments.createCheckout({ items, success_path });

    await base44.asServiceRole.entities.Payment.create({
      ...pending,
      checkout_id: checkout.checkout_id,
      status: "pending",
    });
    if (pending.purchase_type === "job") {
      await base44.asServiceRole.entities.Job.update(pending.job_id, { payment_status: "processing" }).catch(() => {});
    }

    return Response.json({ url: checkout.redirect_url, redirectUrl: checkout.redirect_url, checkoutId: checkout.checkout_id });
  } catch (err) {
    console.error("create-checkout: createCheckout failed", body.kind, body.job_id, err);
    return Response.json({ error: err?.message || "Could not start checkout" }, { status: 502 });
  }
});