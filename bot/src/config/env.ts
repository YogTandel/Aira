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

/**
 * ENV CONFIG
 */
export const env = {
  // Bot
  TOKEN: required('TOKEN', process.env.TOKEN),
  PREFIX: required('PREFIX', process.env.PREFIX),
  CLIENT_ID: required('CLIENT_ID', process.env.CLIENT_ID),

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

  // Devs (comma-separated list of Discord IDs)
  DEVS_IDS: JSON.parse(required('DEVS_IDS', process.env.DEVS_IDS)) as string[],

  // Sentry
  SENTRY_DSN: required('SENTRY_DSN', process.env.SENTRY_DSN || ''),

  // Better Stack (Logtail) - production logging
  LOGTAIL_SOURCE_TOKEN: process.env.LOGTAIL_SOURCE_TOKEN || '',
  LOGTAIL_INGESTION_HOST: process.env.LOGTAIL_INGESTION_HOST || '',
};
