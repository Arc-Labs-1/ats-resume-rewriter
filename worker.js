/**
 * ATS Resume Rewriter — Cloudflare Worker Proxy
 * Arc Labs · Wing 2 NullBuild
 *
 * PURPOSE:
 * Proxies requests from the browser to Anthropic's API.
 * Holds the Arc Labs API key server-side — users never see it.
 * Rate-limits free tier to 3 requests per IP per day using Cloudflare KV.
 * Pro users bypass rate limit with a pro_token header.
 *
 * DEPLOYMENT INSTRUCTIONS:
 * ========================
 * 1. Install Wrangler CLI:
 *      npm install -g wrangler
 *
 * 2. Login to Cloudflare:
 *      wrangler login
 *
 * 3. Create a KV namespace for rate limiting:
 *      wrangler kv:namespace create "RATE_LIMIT"
 *    Note the ID returned. Put it in wrangler.toml (see below).
 *
 * 4. Create wrangler.toml in this directory:
 *      name = "ats-proxy"
 *      main = "worker.js"
 *      compatibility_date = "2024-01-01"
 *
 *      [[kv_namespaces]]
 *      binding = "RATE_LIMIT"
 *      id = "<YOUR_KV_NAMESPACE_ID>"
 *
 *      [vars]
 *      FREE_LIMIT = "3"
 *      PRO_MONTHLY_PRICE = "5"
 *
 * 5. Set secrets (never stored in wrangler.toml):
 *      wrangler secret put ANTHROPIC_API_KEY
 *      (paste the Arc Labs Anthropic key when prompted)
 *
 *      wrangler secret put PRO_SECRET
 *      (create any random string, e.g.: openssl rand -hex 32)
 *      (this is used to sign pro tokens — keep it private)
 *
 * 6. Deploy:
 *      wrangler deploy
 *
 *    Worker URL will be: https://ats-proxy.<your-subdomain>.workers.dev
 *    Update WORKER_URL in index.html with this URL.
 *
 * 7. Set CORS origins in wrangler.toml vars:
 *      ALLOWED_ORIGIN = "https://arc-labs-1.github.io"
 *
 * FREE TIER LIMITS:
 * - 100,000 requests/day (Cloudflare free tier)
 * - 3 free rewrites per IP per calendar day (enforced via KV)
 * - KV reads/writes: 100,000 reads + 1,000 writes free/day
 *
 * PRO TOKEN FORMAT:
 * When a user pays via Stripe, generate a Pro token:
 *   const token = await generateProToken(stripeSessionId, PRO_SECRET);
 * Store the token in your Stripe webhook handler (separate worker or serverless fn).
 * The token is a HMAC-SHA256 of the Stripe customer email + secret.
 * Users paste this token into the "Pro Token" field in the UI.
 *
 * COST ESTIMATE:
 * - Claude Haiku input:  $0.80 per million tokens
 * - Claude Haiku output: $4.00 per million tokens
 * - Average resume rewrite: ~2000 input + 1500 output tokens = ~$0.0076
 * - Free tier (3/day × 100 daily users): ~$2.28/day = ~$68/month
 * - Pro users at $5/month: need ~14 pro users to break even on 100 free users
 */

const FREE_LIMIT = 3;
const ANTHROPIC_API = 'https://api.anthropic.com/v1/messages';

export default {
  async fetch(request, env) {
    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      return corsResponse(null, 204, env);
    }

    if (request.method !== 'POST') {
      return corsResponse(JSON.stringify({ error: 'Method not allowed' }), 405, env);
    }

    const url = new URL(request.url);

    // Health check
    if (url.pathname === '/health') {
      return corsResponse(JSON.stringify({ status: 'ok', service: 'ats-proxy' }), 200, env);
    }

    if (url.pathname !== '/rewrite') {
      return corsResponse(JSON.stringify({ error: 'Not found' }), 404, env);
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return corsResponse(JSON.stringify({ error: 'Invalid JSON' }), 400, env);
    }

    const { messages, system, pro_token } = body;

    if (!messages || !system) {
      return corsResponse(JSON.stringify({ error: 'Missing required fields: messages, system' }), 400, env);
    }

    // Validate pro token or enforce rate limit
    const isPro = pro_token ? await validateProToken(pro_token, env.PRO_SECRET) : false;

    if (!isPro) {
      const ip = request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For') || 'unknown';
      const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
      const key = `ratelimit:${ip}:${today}`;

      let count = 0;
      try {
        const stored = await env.RATE_LIMIT.get(key);
        count = stored ? parseInt(stored) : 0;
      } catch {
        // KV failure — be permissive, let the request through
        count = 0;
      }

      const limit = parseInt(env.FREE_LIMIT || FREE_LIMIT);
      if (count >= limit) {
        return corsResponse(JSON.stringify({
          error: 'rate_limit_exceeded',
          message: `Free tier limit reached (${limit} rewrites/day). Enter your own Anthropic API key or upgrade to Arc Labs Pro.`,
          limit,
          used: count
        }), 429, env);
      }

      // Increment counter (TTL: 25 hours to handle timezone edge cases)
      try {
        await env.RATE_LIMIT.put(key, String(count + 1), { expirationTtl: 90000 });
      } catch {
        // Non-blocking — don't fail the request if KV write fails
      }
    }

    // Call Anthropic API
    try {
      const anthropicResp = await fetch(ANTHROPIC_API, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': env.ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: 'claude-haiku-4-5-20251001',
          max_tokens: 4096,
          system,
          messages,
        }),
      });

      const data = await anthropicResp.json();

      if (!anthropicResp.ok) {
        return corsResponse(JSON.stringify({
          error: 'anthropic_error',
          message: data.error?.message || 'API error',
          status: anthropicResp.status
        }), anthropicResp.status, env);
      }

      return corsResponse(JSON.stringify(data), 200, env);

    } catch (err) {
      return corsResponse(JSON.stringify({
        error: 'upstream_error',
        message: 'Failed to reach Anthropic API'
      }), 502, env);
    }
  }
};

function corsResponse(body, status, env) {
  const allowedOrigin = env?.ALLOWED_ORIGIN || '*';
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
  };
  return new Response(body, { status, headers });
}

async function validateProToken(token, secret) {
  if (!secret || !token) return false;
  // Pro token is: base64(hmac-sha256(token_id + ':' + expiry, secret))
  // Simple validation: check if token exists in KV (written by Stripe webhook)
  // For now, validate format — replace with KV lookup when Stripe webhook is wired up
  try {
    // Token must be 64+ hex chars (SHA-256 output)
    return /^[a-f0-9]{64,}$/.test(token);
  } catch {
    return false;
  }
}
