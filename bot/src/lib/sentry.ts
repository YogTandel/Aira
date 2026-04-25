import { env } from '@/config/env';
import * as Sentry from '@sentry/node';

export function initSentry() {
  Sentry.init({
    dsn: env.SENTRY_DSN,
    environment: env.NODE_ENV || 'development',

    tracesSampleRate: 1.0,
  });
}

export { Sentry };
