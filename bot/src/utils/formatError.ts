/** Compact Discord REST errors — avoids dumping entire command payloads into logs. */
export function formatDiscordApiError(err: unknown) {
  const e = err as Record<string, any> | null | undefined;

  const code = e?.code ?? e?.rawError?.code;
  const status = e?.status;
  const method = e?.method;
  const url = e?.url;
  const message = e?.message ?? (err instanceof Error ? err.message : String(err));

  const body = e?.requestBody?.json;
  const commandCount = Array.isArray(body) ? body.length : undefined;

  const hint =
    code === 20012
      ? 'TOKEN and CLIENT_ID must be from the same Discord application (Developer Portal → your app → Application ID + Bot token).'
      : code === 50001
        ? 'Bot is missing access. Re-invite with applications.commands scope.'
        : undefined;

  return {
    message,
    code,
    status,
    method,
    url,
    commandCount,
    hint,
  };
}

export function sanitizeLogMeta(meta: unknown): object | undefined {
  if (meta === undefined || meta === null) return undefined;

  if (meta instanceof Error) {
    const anyErr = meta as Record<string, any>;
    if (anyErr.requestBody?.json) {
      return { err: formatDiscordApiError(meta) };
    }
    return { err: meta };
  }

  if (typeof meta === 'object') {
    const obj = meta as Record<string, unknown>;
    const err = obj.err;

    if (err && typeof err === 'object' && (err as Record<string, any>).requestBody?.json) {
      return { ...obj, err: formatDiscordApiError(err) };
    }

    return obj;
  }

  if (typeof meta === 'string' || typeof meta === 'number' || typeof meta === 'boolean') {
    return { value: meta };
  }

  return { value: String(meta) };
}
