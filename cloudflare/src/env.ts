export type WebhookEnv = {
  AIRA_BOT_WEBHOOK_URL?: string;
  /** Base URL of the bot HTTP server (for Spotify OAuth proxy). Defaults from webhook URL. */
  AIRA_BOT_INTERNAL_URL?: string;
  TWITCH_EVENT_SECRET?: string;
  KICK_WEBHOOK_SECRET?: string;
};

export function readWebhookEnv(): WebhookEnv {
  const webhookUrl = process.env.AIRA_BOT_WEBHOOK_URL?.trim() || undefined;
  const internal =
    process.env.AIRA_BOT_INTERNAL_URL?.trim() ||
    webhookUrl?.replace(/\/social\/stream-events\/?$/, '') ||
    undefined;

  return {
    AIRA_BOT_WEBHOOK_URL: webhookUrl,
    AIRA_BOT_INTERNAL_URL: internal,
    TWITCH_EVENT_SECRET: process.env.TWITCH_EVENT_SECRET?.trim() || undefined,
    KICK_WEBHOOK_SECRET: process.env.KICK_WEBHOOK_SECRET?.trim() || undefined,
  };
}
