// logger.ts
import chalk, { type ChalkInstance } from 'chalk';
import pino from 'pino';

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
  const time = now.toTimeString().slice(0, 8); // HH:MM:SS
  const ms = String(now.getMilliseconds()).padStart(3, '0');
  return `${time}.${ms}`;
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
// [HH:MM:SS.mmm] LEVEL (pid): message

function formatHeader(level: LogLevel, message: string): string {
  const color = colorMap[level] ?? chalk.white;
  const timestamp = chalk.gray(`[${getTimestamp()}]`);
  const levelStr = color(level.toUpperCase().padEnd(7)); // align: SUCCESS is longest
  const pid = chalk.gray(`(${PID})`);
  return `${timestamp} ${levelStr} ${pid}: ${color(message)}`;
}

// ─── Pino instance (production structured JSON) ──────────────────────────────

const pinoInstance = pino({
  customLevels,
  useOnlyCustomLevels: false,
  level: process.env.LOG_LEVEL ?? 'debug',
});

// ─── Write handler ───────────────────────────────────────────────────────────

function write(level: LogLevel, message: string, meta?: unknown): void {
  const numericLevel = customLevels[level];
  const thresholdLevel = (process.env.LOG_LEVEL as LogLevel) ?? 'debug';
  const threshold = customLevels[thresholdLevel] ?? customLevels.debug;

  if (numericLevel < threshold) return;

  const normalized = normalizeMeta(meta);

  if (process.env.NODE_ENV === 'production') {
    (pinoInstance[level] as pino.LogFn)(normalized ?? {}, message);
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
