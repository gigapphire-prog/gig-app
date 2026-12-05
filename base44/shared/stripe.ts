// Minimal Stripe REST helpers shared by checkout, confirmation and webhook handlers.
const API = 'https://api.stripe.com/v1';
// One recurring price per plan: customers who hire licensed services, and workers who take licensed work.
const LOOKUP_KEYS = {
  customer: 'gig_membership_monthly',
  worker: 'gig_worker_licensed_monthly',
};

function secret() {
  const key = Deno.env.get('STRIPE_SECRET_KEY');
  if (!key) throw new Error('Stripe is not configured');
  return key;
}

function appId() {
  return Deno.env.get('BASE44_APP_ID') || '';
}

function flatten(value, prefix, out) {
  if (value === undefined || value === null) return out;
  if (Array.isArray(value)) {
    value.forEach((item, index) => flatten(item, `${prefix}[${index}]`, out));
    return out;
  }
  if (typeof value === 'object') {
    Object.entries(value).forEach(([key, item]) => flatten(item, prefix ? `${prefix}[${key}]` : key, out));
    return out;
  }
  out.append(prefix, String(value));
  return out;
}

export async function stripeRequest(path, { method = 'GET', params, idempotencyKey } = {}) {
  const headers = {
    Authorization: `Bearer ${secret()}`,
    'Stripe-Version': '2025-10-29.clover',
  };
  let body;
  if (params) {
    headers['Content-Type'] = 'application/x-www-form-urlencoded';
    body = flatten(params, '', new URLSearchParams()).toString();
  }
  if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;
  const res = await fetch(`${API}${path}`, { method, headers, body });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error('stripe request failed', method, path, data?.error?.message || res.status);
    throw new Error(data?.error?.message || 'Stripe request failed');
  }
  return data;
}

async function membershipProductId() {
  const products = await stripeRequest('/products?active=true&limit=100');
  const found = (products?.data || []).find((p) => p.name === 'GIG Membership');
  if (found) return found.id;
  const created = await stripeRequest('/products', {
    method: 'POST',
    params: { name: 'GIG Membership', description: 'GIG customer and worker membership, billed monthly', metadata: { base44_app_id: appId() } },
    idempotencyKey: 'gig_membership_product',
  });
  return created.id;
}

// The price is always resolved server-side from admin-owned settings, never from the browser.
export async function membershipPrice(settings, ownerType = 'customer') {
  const owner = ownerType === 'worker' ? 'worker' : 'customer';
  const lookupKey = LOOKUP_KEYS[owner];
  const amount = Math.round((owner === 'worker'
    ? Number(settings?.worker_license_price ?? 20)
    : Number(settings?.subscription_price ?? 14.99)) * 100);
  const prices = await stripeRequest(`/prices?lookup_keys[]=${lookupKey}&active=true&limit=1`);
  const existing = (prices?.data || [])[0];
  if (existing && existing.unit_amount === amount && existing.currency === 'usd' && existing.recurring?.interval === 'month') {
    return existing;
  }
  const product = await membershipProductId();
  return stripeRequest('/prices', {
    method: 'POST',
    params: {
      product,
      currency: 'usd',
      unit_amount: amount,
      recurring: { interval: 'month' },
      lookup_key: lookupKey,
      transfer_lookup_key: true,
      nickname: `GIG ${owner === 'worker' ? 'worker licensed' : 'customer licensed'} $${(amount / 100).toFixed(2)}/month`,
      metadata: { base44_app_id: appId() },
    },
    idempotencyKey: `gig_price_${owner}_${amount}`,
  });
}

export async function findOrCreateCustomer({ email, name, userId }) {
  if (!email) throw new Error('A billing email is required');
  const existing = await stripeRequest(`/customers?email=${encodeURIComponent(email)}&limit=1`);
  const found = (existing?.data || [])[0];
  if (found) return found;
  return stripeRequest('/customers', {
    method: 'POST',
    params: { email, name: name || undefined, metadata: { base44_app_id: appId(), gig_user_id: userId || '' } },
    idempotencyKey: `gig_customer_${userId || email}`,
  });
}

export async function getSubscription(subscriptionId) {
  if (!subscriptionId) return null;
  return stripeRequest(`/subscriptions/${subscriptionId}`).catch(() => null);
}

// Stripe signature verification (HMAC SHA-256 of "timestamp.payload").
export async function verifyStripeSignature(payload, header, signingSecret) {
  if (!header || !signingSecret) return false;
  const parts = {};
  header.split(',').forEach((part) => {
    const [key, value] = part.split('=');
    if (!key || !value) return;
    parts[key] = parts[key] || [];
    parts[key].push(value);
  });
  const timestamp = parts.t?.[0];
  const signatures = parts.v1 || [];
  if (!timestamp || !signatures.length) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(signingSecret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${timestamp}.${payload}`));
  const expected = Array.from(new Uint8Array(mac)).map((b) => b.toString(16).padStart(2, '0')).join('');
  return signatures.some((signature) => signature === expected);
}