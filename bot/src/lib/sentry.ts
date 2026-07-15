import * as Sentry from '@sentry/node';

function formatNestedErrors(err: unknown, depth = 0): string {
  if (!err || depth > 4) return '';
  const anyErr = err as {
    message?: string;
    name?: string;
    errors?: unknown;
  };

  const parts: string[] = [];
  if (anyErr.name || anyErr.message) {
    parts.push(`${anyErr.name ?? 'Error'}: ${anyErr.message ?? ''}`.trim());
  }

  if (Array.isArray(anyErr.errors)) {
    for (const nested of anyErr.errors) {
      // shapeshift CombinedPropertyError: [key, Error] tuples
      if (Array.isArray(nested) && nested.length >= 2) {
        parts.push(`[${String(nested[0])}] ${formatNestedErrors(nested[1], depth + 1)}`);
      } else {
        parts.push(formatNestedErrors(nested, depth + 1));
      }
    }
  }

  return parts.filter(Boolean).join(' | ');
}

function sentryBeforeSend(
  event: Sentry.ErrorEvent,
  hint: Sentry.EventHint,
): Sentry.ErrorEvent | null {
  const original = hint.originalException;
  const detail = formatNestedErrors(original);
  if (detail && event.exception?.values?.[0]) {
    // Expand vague shapeshift "Received one or more errors" for triage.
    if (
      !event.exception.values[0].value ||
      event.exception.values[0].value === 'Received one or more errors'
    ) {
      event.exception.values[0].value = detail.slice(0, 500);
    }
    event.extra = { ...event.extra, nestedValidationErrors: detail };
  }

  // Drop musicard barColor console spam if it ever gets tagged as an event.
  const msg = event.message || event.exception?.values?.[0]?.value || '';
  if (typeof msg === 'string' && msg.includes('barColorDuo')) {
    return null;
  }

  return event;
}

/** Shared options — keep early env.ts init and index initSentry() in sync. */
export function getSentryInitOptions(): Sentry.NodeOptions {
  return {
    dsn: process.env.SENTRY_DSN,
    environment: process.env.NODE_ENV || 'development',
    tracesSampleRate: 1.0,
    beforeSend: sentryBeforeSend,
  };
}

export function initSentry() {
  if (!process.env.SENTRY_DSN) return;
  Sentry.init(getSentryInitOptions());
}

export { Sentry };
