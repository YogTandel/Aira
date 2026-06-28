import pino from 'pino';
import { env } from '@/config/env';
import { Logtail } from '@logtail/node';
import chalk, { type ChalkInstance } from 'chalk';

// ─── Custom level definitions ────────────────────────────────────────────────
const customLevels = {
  error: 50,
  warn: 40,
  info: 30,
  success: 35,
  debug: 20,
} as const;

type LogLevel = keyof typeof customLevels;

// ─── Chalk color map ─────────────────────────────────────────────────────────
const colorMap: Record<LogLevel, ChalkInstance> = {
  error: chalk.bold.red,
  warn: chalk.bold.yellow,
  info: chalk.bold.cyan,
  success: chalk.bold.greenBright,
  debug: chalk.bold.blue,
};

// ─── PID (cached once) ───────────────────────────────────────────────────────
const PID = process.pid;

// ─── Timestamp: HH:MM:SS.mmm ─────────────────────────────────────────────────
function getTimestamp(): string {
  const now = new Date();
  const time = now.toTimeString().slice(0, 8);
  return `${time}`;
}

// ─── Pretty-print meta object (like pino-pretty) ─────────────────────────────
// Renders each top-level key on its own indented line.
// Nested objects/arrays get JSON-formatted with indentation.
function prettyMeta(obj: object, indent = '    '): string {
  const lines: string[] = [];

  for (const [key, val] of Object.entries(obj)) {
    if (val === null || val === undefined) {
      lines.push(`${indent}${chalk.white(key + ':')} ${chalk.gray(String(val))}`);
    } else if (val instanceof Error) {
      lines.push(`${indent}${chalk.white(key + ':')} {`);
      lines.push(`${indent}  ${chalk.white('"type":')} ${chalk.green('"Error"')},`);
      lines.push(`${indent}  ${chalk.white('"message":')} ${chalk.green(`"${val.message}"`)},`);
      lines.push(`${indent}  ${chalk.white('"stack":')}`);
      val.stack?.split('\n').forEach((line) => {
        lines.push(`${indent}    ${chalk.gray(line)}`);
      });
      lines.push(`${indent}}`);
    } else if (typeof val === 'object') {
      const json = JSON.stringify(val, null, 2)
        .split('\n')
        .map((line, i) => (i === 0 ? line : indent + '  ' + line))
        .join('\n');
      lines.push(`${indent}${chalk.white(key + ':')} ${chalk.gray(json)}`);
    } else if (typeof val === 'string') {
      lines.push(`${indent}${chalk.white(key + ':')} ${chalk.green(`"${val}"`)}`);
    } else {
      lines.push(`${indent}${chalk.white(key + ':')} ${chalk.yellow(String(val))}`);
    }
  }

  return lines.join('\n');
}

// ─── Normalize any meta to a plain object ────────────────────────────────────
function normalizeMeta(meta: unknown): object | undefined {
  if (meta === undefined || meta === null) return undefined;
  if (meta instanceof Error) return { err: meta };
  if (typeof meta === 'object') return meta as object;
  if (typeof meta === 'string' || typeof meta === 'number' || typeof meta === 'boolean') {
    return { value: meta };
  }
  return { value: String(meta) };
}

// ─── Format the header line ───────────────────────────────────────────────────
function formatHeader(level: LogLevel, message: string): string {
  const color = colorMap[level] ?? chalk.white;
  const timestamp = chalk.gray(`[${getTimestamp()}]`);
  const levelStr = color(level.toUpperCase().padEnd(7));
  const pid = chalk.gray(`(${PID})`);
  return `${timestamp} ${levelStr} ${pid}: ${color(message)}`;
}

// ─── Pino instance (production structured JSON to stdout) ────────────────────
const pinoInstance = pino({
  customLevels,
  useOnlyCustomLevels: false,
  level: process.env.LOG_LEVEL ?? 'debug',
});

// ─── Logtail / Better Stack instance (production only) ───────────────────────
const logtail: Logtail | null =
  env.NODE_ENV === 'production' && env.LOGTAIL_SOURCE_TOKEN && env.LOGTAIL_INGESTION_HOST
    ? new Logtail(env.LOGTAIL_SOURCE_TOKEN, {
        endpoint: `https://${env.LOGTAIL_INGESTION_HOST}`,
      })
    : null;

// ─── Write handler ───────────────────────────────────────────────────────────
function write(level: LogLevel, message: string, meta?: unknown): void {
  const numericLevel = customLevels[level];
  const thresholdLevel = (process.env.LOG_LEVEL as LogLevel) ?? 'debug';
  const threshold = customLevels[thresholdLevel] ?? customLevels.debug;

  if (numericLevel < threshold) return;

  const normalized = normalizeMeta(meta);

  if (process.env.NODE_ENV === 'production') {
    (pinoInstance[level] as pino.LogFn)(normalized ?? {}, message);

    // Also send to Better Stack if configured
    if (logtail) {
      try {
        const ctx = (normalized ?? {}) as Record<string, unknown>;
        const logtailMap: Record<
          string,
          (msg: string, ctx?: Record<string, unknown>) => Promise<any>
        > = {
          error: (m, c) => logtail.error(m, c),
          warn: (m, c) => logtail.warn(m, c),
          info: (m, c) => logtail.info(m, c),
          success: (m, c) => logtail.info(m, c), // map custom 'success' level to info
          debug: (m, c) => logtail.debug(m, c),
        };
        logtailMap[level]?.(message, ctx);

        // Flush immediately for error and warn so they show up in Better Stack ASAP
        if (level === 'error' || level === 'warn') {
          logtail.flush().catch(() => {});
        }
      } catch {
        // Logtail errors are non-fatal
      }
    }

    return;
  }

  const header = formatHeader(level, message);

  if (normalized && Object.keys(normalized).length) {
    const body = prettyMeta(normalized);
    process.stdout.write(`${header}\n${body}\n`);
  } else {
    process.stdout.write(`${header}\n`);
  }
}

// ─── Public API ──────────────────────────────────────────────────────────────
export const logger = {
  error: (msg: string, meta?: unknown) => write('error', msg, meta),
  warn: (msg: string, meta?: unknown) => write('warn', msg, meta),
  info: (msg: string, meta?: unknown) => write('info', msg, meta),
  success: (msg: string, meta?: unknown) => write('success', msg, meta),
  debug: (msg: string, meta?: unknown) => write('debug', msg, meta),
} as const;

export { logtail };
