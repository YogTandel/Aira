import 'dotenv/config';
import { Sentry } from '@/lib/sentry';

/**
 * INIT SENTRY EARLY (before anything else)
 */
if (process.env.SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    tracesSampleRate: 1.0,
    environment: process.env.NODE_ENV || 'development',
  });
}

/**
 * Helper to validate env variables
 */
function required(name: string, value: string | undefined) {
  if (!value) {
    const error = new Error(`❌ Missing environment variable: ${name}`);

    Sentry.captureException(error);

    throw error;
  }
  return value;
}

function parseFleetWorkerIds(): string[] {
  const raw = process.env.FLEET_WORKER_IDS?.trim();
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as string[];
      if (Array.isArray(parsed)) return parsed.filter(Boolean);
    } catch {
      // fall through
    }
  }

  return [
    process.env.WORKER_1_BOT_ID?.trim(),
    process.env.WORKER_2_BOT_ID?.trim(),
    // Worker 3 off for now — re-enable by adding WORKER_3_BOT_ID to FLEET_WORKER_IDS JSON
    // and starting compose profile worker3.
  ].filter((id): id is string => Boolean(id));
}

function parseBotRole(): 'manager' | 'worker' {
  const role = process.env.BOT_ROLE || 'manager';
  if (role !== 'manager' && role !== 'worker') {
    throw new Error(`Invalid BOT_ROLE: ${role} (expected manager or worker)`);
  }
  return role;
}

if (process.env.BOT_ROLE === 'worker' && !process.env.WORKER_ID?.trim()) {
  throw new Error('WORKER_ID is required when BOT_ROLE=worker');
}

function parseWorkerId(): '' | '1' | '2' | '3' {
  const id = process.env.WORKER_ID?.trim() || '';
  if (id === '1' || id === '2' || id === '3') return id;
  return '';
}

/**
 * ENV CONFIG
 */
export const env = {
  // Bot
  TOKEN: required('TOKEN', process.env.TOKEN),
  PREFIX: required('PREFIX', process.env.PREFIX),
  CLIENT_ID: required('CLIENT_ID', process.env.CLIENT_ID),

  // Fleet (manager + worker bots)
  BOT_ROLE: parseBotRole(),
  WORKER_ID: parseWorkerId(),
  SKIP_COMMAND_DEPLOY: process.env.SKIP_COMMAND_DEPLOY === '1',
  FLEET_WORKER_IDS: parseFleetWorkerIds(),
  WORKER_1_BOT_ID: process.env.WORKER_1_BOT_ID?.trim() || '',
  WORKER_2_BOT_ID: process.env.WORKER_2_BOT_ID?.trim() || '',
  WORKER_3_BOT_ID: process.env.WORKER_3_BOT_ID?.trim() || '',

  // App
  NODE_ENV: process.env.NODE_ENV || 'development',
  VERSION: process.env.VERSION || '1.0.0',
  WS_URL: process.env.WS_URL || '',

  // Database (Turso / libSQL)
  TURSO_DATABASE_URL: required('TURSO_DATABASE_URL', process.env.TURSO_DATABASE_URL),
  TURSO_AUTH_TOKEN: required('TURSO_AUTH_TOKEN', process.env.TURSO_AUTH_TOKEN),

  // Redis (optional — in-memory fallback when unset)
  REDIS_URL: process.env.REDIS_URL || '',

  // Logs (your multi-channel system)
  COMMAND_LOG_CHANNEL_ID: process.env.COMMAND_LOG_CHANNEL_ID || '',
  ERROR_LOG_CHANNEL_ID: process.env.ERROR_LOG_CHANNEL_ID || '',
  STATUS_LOG_CHANNEL_ID: process.env.STATUS_LOG_CHANNEL_ID || '',
  GUILD_LOG_CHANNEL_ID: process.env.GUILD_LOG_CHANNEL_ID || '',

  // Cloudinary (for image uploads)
  CLOUDINARY_CLOUD_NAME: required('CLOUDINARY_CLOUD_NAME', process.env.CLOUDINARY_CLOUD_NAME),
  CLOUDINARY_API_KEY: required('CLOUDINARY_API_KEY', process.env.CLOUDINARY_API_KEY),
  CLOUDINARY_API_SECRET: required('CLOUDINARY_API_SECRET', process.env.CLOUDINARY_API_SECRET),

  // Devs (JSON array of Discord IDs)
  DEVS_IDS: (JSON.parse(required('DEVS_IDS', process.env.DEVS_IDS)) as string[]).filter(
    (id) => typeof id === 'string' && id.trim().length > 0,
  ),

  // Sentry
  SENTRY_DSN: required('SENTRY_DSN', process.env.SENTRY_DSN || ''),
};
