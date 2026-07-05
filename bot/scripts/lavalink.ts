import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const LAVALINK_DIR = path.join(ROOT, 'lavalink');
const JAR_PATH = path.join(LAVALINK_DIR, 'Lavalink.jar');
const VERSION_FILE = path.join(LAVALINK_DIR, 'version.json');
const COMPOSE_FILE = path.join(LAVALINK_DIR, 'docker-compose.yml');
const ENV_PATH = path.join(ROOT, '.env');

type VersionInfo = {
  lavalink: string;
  youtubePlugin: string;
  jarUrl: string;
};

function loadEnvFile() {
  if (!existsSync(ENV_PATH)) return;

  const content = readFileSync(ENV_PATH, 'utf8');
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;

    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

function readVersion(): VersionInfo {
  return JSON.parse(readFileSync(VERSION_FILE, 'utf8')) as VersionInfo;
}

async function downloadJar() {
  const version = readVersion();
  console.log(`Downloading Lavalink ${version.lavalink}...`);

  const response = await fetch(version.jarUrl);
  if (!response.ok) {
    throw new Error(`Download failed (${response.status}): ${version.jarUrl}`);
  }

  const buffer = Buffer.from(await response.arrayBuffer());
  writeFileSync(JAR_PATH, buffer);

  console.log(`Saved ${JAR_PATH} (${(buffer.length / 1024 / 1024).toFixed(1)} MB)`);
  console.log(`Plugins download automatically on first Lavalink start.`);
}

function ensureDirs() {
  mkdirSync(path.join(LAVALINK_DIR, 'logs'), { recursive: true });
  mkdirSync(path.join(LAVALINK_DIR, 'plugins'), { recursive: true });
}

function javaExecutableName() {
  return process.platform === 'win32' ? 'java.exe' : 'java';
}

function discoverJavaCandidates(): string[] {
  const candidates: string[] = [];

  if (process.env.JAVA_HOME) {
    candidates.push(path.join(process.env.JAVA_HOME, 'bin', javaExecutableName()));
  }

  if (process.platform === 'win32') {
    const programFiles = [
      process.env['ProgramFiles'],
      process.env['ProgramFiles(x86)'],
      process.env.LOCALAPPDATA,
    ].filter(Boolean) as string[];

    const roots = [
      ...programFiles.flatMap((root) => [
        path.join(root, 'Microsoft'),
        path.join(root, 'Eclipse Adoptium'),
        path.join(root, 'Java'),
        path.join(root, 'Programs', 'Eclipse Adoptium'),
      ]),
    ];

    for (const root of roots) {
      if (!existsSync(root)) continue;

      let entries: string[] = [];
      try {
        entries = readdirSync(root, { withFileTypes: true })
          .filter((entry) => entry.isDirectory())
          .map((entry) => path.join(root, entry.name, 'bin', javaExecutableName()));
      } catch {
        continue;
      }

      candidates.push(...entries);
    }
  }

  candidates.push('java');
  return [...new Set(candidates)];
}

async function resolveJava(): Promise<string | null> {
  for (const candidate of discoverJavaCandidates()) {
    if (candidate !== 'java' && !existsSync(candidate)) continue;

    const ok = await new Promise<boolean>((resolve) => {
      const proc = spawn(candidate, ['-version'], { stdio: ['ignore', 'pipe', 'pipe'] });
      let stderr = '';

      proc.stderr.on('data', (chunk) => {
        stderr += chunk.toString();
      });

      proc.on('error', () => resolve(false));

      proc.on('close', (code) => {
        if (code !== 0) {
          resolve(false);
          return;
        }

        const match = stderr.match(/version "(\d+)/);
        const major = match ? Number(match[1]) : 0;
        resolve(major >= 17);
      });
    });

    if (ok) return candidate;
  }

  return null;
}

async function isDockerAvailable(): Promise<boolean> {
  return new Promise((resolve) => {
    const proc = spawn('docker', ['info'], { stdio: 'ignore', shell: false });

    proc.on('error', () => resolve(false));
    proc.on('close', (code) => resolve(code === 0));
  });
}

function runProcess(
  command: string,
  args: string[],
  cwd = ROOT,
  env: NodeJS.ProcessEnv = process.env,
) {
  return new Promise<number | null>((resolve) => {
    const proc = spawn(command, args, {
      cwd,
      stdio: 'inherit',
      shell: false,
      env,
    });

    proc.on('error', (error) => {
      console.error(error.message);
      resolve(1);
    });

    proc.on('close', (code) => resolve(code));
  });
}

function buildLavalinkEnv(overrides: NodeJS.ProcessEnv = {}) {
  return {
    ...process.env,
    ...overrides,
    // Bot .env SENTRY_DSN must not be forwarded — Lavalink would report Java errors to the bot project.
    SENTRY_DSN: '',
    SENTRY_ENVIRONMENT: '',
  };
}

async function startJar(java: string) {
  loadEnvFile();
  ensureDirs();

  if (!existsSync(JAR_PATH)) {
    console.log('Lavalink.jar not found — downloading...');
    await downloadJar();
  }

  const password = process.env.LAVALINK_PASSWORD || 'youshallnotpass';
  const port = process.env.LAVALINK_PORT || '2333';

  console.log(`Starting Lavalink (Java) on port ${port}`);

  const code = await runProcess(
    java,
    ['-Xmx1G', '-jar', JAR_PATH],
    LAVALINK_DIR,
    buildLavalinkEnv({
      LAVALINK_PASSWORD: password,
      LAVALINK_PORT: port,
    }),
  );

  process.exit(code ?? 0);
}

async function startDocker() {
  loadEnvFile();
  ensureDirs();

  const port = process.env.LAVALINK_PORT || '2333';
  console.log(`Starting Lavalink (Docker) on port ${port}`);
  console.log('Tip: install JDK 17+ to use `bun run lavalink:java` without Docker.');

  const code = await runProcess('docker', ['compose', '-f', COMPOSE_FILE, 'up']);
  process.exit(code ?? 0);
}

async function start() {
  loadEnvFile();

  const mode = process.argv[3];
  if (mode === 'docker') {
    await startDocker();
    return;
  }

  if (mode === 'java') {
    const java = await resolveJava();
    if (!java) {
      console.error(
        'Java 17+ not found. Install Microsoft OpenJDK 17:\n' +
          '  winget install Microsoft.OpenJDK.17\n' +
          'Or use Docker: bun run lavalink:docker',
      );
      process.exit(1);
    }

    await startJar(java);
    return;
  }

  const java = await resolveJava();
  if (java) {
    await startJar(java);
    return;
  }

  if (await isDockerAvailable()) {
    console.log('Java not found — falling back to Docker.');
    await startDocker();
    return;
  }

  console.error(
    'Cannot start Lavalink:\n' +
      '  • Install JDK 17+: winget install Microsoft.OpenJDK.17\n' +
      '  • Or start Docker Desktop, then run: bun run lavalink:docker',
  );
  process.exit(1);
}

const command = process.argv[2] ?? 'start';

if (command === 'download') {
  ensureDirs();
  await downloadJar();
} else if (command === 'start') {
  await start();
} else {
  console.error('Usage: bun run scripts/lavalink.ts [download|start] [java|docker]');
  process.exit(1);
}
