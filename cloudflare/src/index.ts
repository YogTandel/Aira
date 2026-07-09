/**
 * Placeholder Cloudflare Worker for future Twitch EventSub + Kick webhooks.
 *
 * Aira currently uses polling for Twitch/Kick live alerts (no domain required).
 * When you have a public URL, wire this worker to forward events to the bot.
 *
 * Deploy: cd cloudflare && bun install && bun run deploy
 * Dev:     bun run dev
 */

export interface Env {
  AIRA_BOT_WEBHOOK_URL?: string;
  TWITCH_EVENT_SECRET?: string;
  KICK_WEBHOOK_SECRET?: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === 'GET' && url.pathname === '/') {
      return Response.json({
        service: 'aira-stream-webhooks',
        status: 'ready',
        mode: 'placeholder',
        note: 'Twitch/Kick alerts currently use polling in the bot. EventSub forwarding will be enabled here later.',
      });
    }

    // Twitch EventSub challenge
    if (url.pathname === '/twitch-eventsub' && request.method === 'POST') {
      const body = (await request.json()) as {
        challenge?: string;
        subscription?: { type?: string };
      };
      if (body.challenge) {
        return new Response(body.challenge, { status: 200 });
      }
      // TODO: verify HMAC, forward to env.AIRA_BOT_WEBHOOK_URL
      return Response.json({ ok: true, forwarded: false });
    }

    if (url.pathname === '/kick-eventsub' && request.method === 'POST') {
      // TODO: verify Kick signature, forward to bot
      return Response.json({ ok: true, forwarded: false });
    }

    return new Response('Not found', { status: 404 });
  },
};
