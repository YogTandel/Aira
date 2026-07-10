import type { WebhookEnv } from './env';

export function healthResponse(mode: 'worker' | 'local') {
  return {
    service: 'aira-stream-webhooks',
    status: 'ready',
    mode,
    endpoints: {
      twitch: '/twitch-eventsub',
      kick: '/kick-eventsub',
    },
    note:
      mode === 'local'
        ? 'Local Bun server on the same VPS as the Aira bot (docker service: aira-webhooks).'
        : 'Cloudflare Worker — Twitch/Kick alerts still use polling in the bot until forwarding is fully wired.',
  };
}

async function forwardToBot(env: WebhookEnv, payload: unknown): Promise<boolean> {
  if (!env.AIRA_BOT_WEBHOOK_URL) return false;

  const res = await fetch(env.AIRA_BOT_WEBHOOK_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(10_000),
  });

  return res.ok;
}

export async function handleTwitchEventSub(
  request: Request,
  env: WebhookEnv,
): Promise<Response> {
  const body = (await request.json()) as {
    challenge?: string;
    subscription?: { type?: string };
  };

  if (body.challenge) {
    return new Response(body.challenge, { status: 200 });
  }

  let forwarded = false;
  try {
    forwarded = await forwardToBot(env, {
      platform: 'twitch',
      headers: Object.fromEntries(request.headers.entries()),
      body,
    });
  } catch {
    forwarded = false;
  }

  return Response.json({ ok: true, forwarded });
}

export async function handleKickEventSub(
  request: Request,
  env: WebhookEnv,
): Promise<Response> {
  let body: unknown = null;
  try {
    body = await request.json();
  } catch {
    body = null;
  }

  let forwarded = false;
  try {
    forwarded = await forwardToBot(env, {
      platform: 'kick',
      headers: Object.fromEntries(request.headers.entries()),
      body,
    });
  } catch {
    forwarded = false;
  }

  return Response.json({ ok: true, forwarded });
}
