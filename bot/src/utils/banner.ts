import { env } from '@/config/env';
import { logger } from '@/utils/logger';

function plainBanner(): string {
  return [
    '  █████╗ ██╗██████╗  █████╗',
    ' ██╔══██╗██║██╔══██╗██╔══██╗',
    ' ███████║██║██████╔╝███████║',
    ' ██╔══██║██║██╔══██╗██╔══██║',
    ' ██║  ██║██║██║  ██║██║  ██║',
    ' ╚═╝  ╚═╝╚═╝╚═╝  ╚═╝╚═╝  ╚═╝',
    '',
    '  🚀 Aira Bot',
    '  Developer: sm0kii',
    '  Website: https://your-site.com',
    '  Discord: https://discord.gg/DgVYYukE83',
  ].join('\n');
}

export function showBanner() {
  if (env.NODE_ENV === 'production') {
    // Plain text — renders properly in Better Stack / Logtail
    logger.info(`\n${plainBanner()}\n`);
    return;
  }

  // ── Dev: fancy boxed banner with colors ──────────────────────────────
  const boxen = require('boxen');
  const chalk = require('chalk');
  const gradient = require('gradient-string');

  const titleGradient = gradient(['#ff00cc', '#3333ff']);
  const title = titleGradient.multiline(`
      █████╗ ██╗██████╗  █████╗
     ██╔══██╗██║██╔══██╗██╔══██╗
     ███████║██║██████╔╝███████║
     ██╔══██║██║██╔══██╗██╔══██║
     ██║  ██║██║██║  ██║██║  ██║
     ╚═╝  ╚═╝╚═╝╚═╝  ╚═╝╚═╝  ╚═╝
     `);

  const content = [
    chalk.bold.white('🚀 Aira Bot'),
    chalk.gray('Developer: ') + chalk.white('sm0kii'),
    chalk.gray('Website: ') + chalk.cyan('https://your-site.com'),
    chalk.gray('Discord: ') + chalk.blue('https://discord.gg/DgVYYukE83'),
  ].join('\n');

  const box = boxen(`${title}\n${content}`, {
    padding: 1,
    margin: 1,
    borderStyle: 'round',
    borderColor: 'magenta',
    align: 'center',
  });

  process.stdout.write(box + '\n');
}
