// Base44 Payments checkout — base44/functions/create-checkout/entry.ts
//
// Provided by the platform. Edit only the two regions marked `// ===== APP-SPECIFIC =====`: resolve,
// SERVER-SIDE, what the buyer is purchasing and its price (NEVER take an amount from the browser), and
// save the pending purchase record for `checkout.checkout_id` once the checkout exists.
// PUBLIC by design: storefront buyers often have no account, so never 401 here.

import { createClientFromRequest } from "npm:@base44/sdk@0.8.54";

const arr = (value) => (Array.isArray(value) ? value : (value?.items || []));

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }
  const base44 = createClientFromRequest(req);
  const body = await req.json().catch(() => ({}));

  // ===== APP-SPECIFIC =====
  // Amounts are in minor units (2500 = $25.00). The amount always comes from a stored record,
  // never from the request body. `success_path` must be a real, publicly reachable route.
  const kind = body.kind === "subscription" ? "subscription" : "job";
  let items = [];
  let success_path = "/dashboard";
  let pending = null;

  if (kind === "subscription") {
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: "Sign in to start a membership" }, { status: 401 });
    const ownerType = user.account_type === "worker" ? "worker" : "customer";
    if (ownerType === "worker") {
      const worker = arr(await base44.asServiceRole.entities.WorkerProfile.filter({ user_id: user.id }))[0];
      if (!worker) return Response.json({ error: "Create a worker profile first" }, { status: 400 });
      if (worker.account_status === "suspended") return Response.json({ error: "Your worker account is suspended" }, { status: 403 });
    } else {
      const customer = arr(await base44.asServiceRole.entities.CustomerProfile.filter({ user_id: user.id }))[0];
      if (!customer) return Response.json({ error: "Finish your customer profile first" }, { status: 400 });
    }
    const settingsRows = await base44.asServiceRole.entities.PlatformSettings.list("-created_date", 1);
    const settings = arr(settingsRows)[0] || {};
    if (settings.subscriptions_enabled === false) {
      return Response.json({ error: "Subscriptions are currently disabled" }, { status: 400 });
    }
    const subscriptions = arr(await base44.asServiceRole.entities.Subscription.filter({ user_id: user.id }));
    const live = subscriptions.find((s) => ["trialing", "active", "promo"].includes(s.status) && !s.cancel_at_period_end);
    if (live) return Response.json({ error: "You already have an active membership" }, { status: 409 });
    // Never open a second checkout while one is still open for this person.
    const openCheckouts = arr(await base44.asServiceRole.entities.Payment.filter({
      customer_id: user.id,
      purchase_type: "subscription",
      status: { $in: ["pending", "processing"] },
    }));
    if (openCheckouts.length) {
      return Response.json({ error: "You already have a membership checkout in progress. Finish it before starting another." }, { status: 409 });
    }
    const price = Math.round(Number(settings.subscription_price || 14.99) * 100);
    if (price < 50) return Response.json({ error: "Subscription price is below the payment minimum" }, { status: 400 });
    const plan = ownerType === "worker" ? "GIG Worker Monthly" : "GIG Customer Monthly";
    items = [{ name: plan, amount: price, quantity: 1, recurring: { frequency: "month" } }];
    success_path = "/subscription?checkout=success";
    pending = {
      purchase_type: "subscription",
      job_id: "",
      job_title: plan,
      customer_id: user.id,
      customer_email: user.email,
      worker_id: ownerType === "worker" ? user.id : "",
      worker_email: ownerType === "worker" ? user.email : "",
      amount: price / 100,
      status: "pending",
      description: `${plan} — monthly membership`,
    };
  } else {
    const jobId = String(body.job_id ?? "");
    const job = await base44.asServiceRole.entities.Job.get(jobId)
      .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!job) return Response.json({ error: "Job not found" }, { status: 404 });
    if (job.payment_status === "paid") return Response.json({ error: "This job is already paid" }, { status: 409 });
    if (!job.assigned_worker_id) {
      return Response.json({ error: "A worker must be assigned before the job can be paid" }, { status: 400 });
    }
    const amount = Number(job.quoted_amount || job.budget || 0);
    if (!amount || amount < 0.5) return Response.json({ error: "This job has no payable amount" }, { status: 400 });
    const settingsRows = await base44.asServiceRole.entities.PlatformSettings.list("-created_date", 1);
    const settings = arr(settingsRows)[0] || {};
    const rate = Number(job.commission_rate ?? settings.commission_rate ?? 20);
    const commission = Number(job.commission_amount ?? Math.round(amount * (rate / 100) * 100) / 100);
    items = [{ name: `GIG job: ${job.title}`, amount: Math.round(amount * 100), quantity: 1 }];
    success_path = `/jobs/${job.id}?payment=success`;
    pending = {
      purchase_type: "job",
      job_id: job.id,
      job_title: job.title,
      customer_id: job.customer_id,
      customer_email: job.customer_email,
      worker_id: job.assigned_worker_id || "",
      worker_email: job.assigned_worker_email || "",
      amount,
      commission_rate: rate,
      commission_amount: commission,
      worker_earnings: Number(job.worker_earnings ?? Math.round((amount - commission) * 100) / 100),
      status: "pending",
      description: `GIG job payment: ${job.title}`,
    };
  }
  // ===== END APP-SPECIFIC =====

  try {
    const checkout = await base44.asServiceRole.payments.createCheckout({ items, success_path });

    // ===== APP-SPECIFIC =====
    // Save a purchase record for `checkout.checkout_id` BEFORE returning: what it unlocks, for whom,
    // `status: "pending"` (RLS: only admins write it). The Thank You page and the payment workflow
    // find the purchase by this id, so a checkout with no record can never be granted.
    await base44.asServiceRole.entities.Payment.create({
      ...pending,
      checkout_id: checkout.checkout_id,
      status: "pending",
    });
    if (pending.purchase_type === "job") {
      await base44.asServiceRole.entities.Job.update(pending.job_id, { payment_status: "processing" }).catch(() => {});
    }
    // ===== END APP-SPECIFIC =====

    return Response.json({ redirectUrl: checkout.redirect_url, checkoutId: checkout.checkout_id });
  } catch (err) {
    console.error("create-checkout: createCheckout failed", body.kind, body.job_id, err);
    return Response.json({ error: err?.message || "Could not start checkout" }, { status: 502 });
  }
});