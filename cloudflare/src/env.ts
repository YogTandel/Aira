export type WebhookEnv = {
  AIRA_BOT_WEBHOOK_URL?: string;
  TWITCH_EVENT_SECRET?: string;
  KICK_WEBHOOK_SECRET?: string;
};

export function readWebhookEnv(): WebhookEnv {
  return {
    AIRA_BOT_WEBHOOK_URL: process.env.AIRA_BOT_WEBHOOK_URL?.trim() || undefined,
    TWITCH_EVENT_SECRET: process.env.TWITCH_EVENT_SECRET?.trim() || undefined,
    KICK_WEBHOOK_SECRET: process.env.KICK_WEBHOOK_SECRET?.trim() || undefined,
  };
}
