import boxen from 'boxen';
import chalk from 'chalk';
import { env } from '@/config/env';
import {
  SUPPORT_SERVER_URL,
  WEBSITE_URL,
} from '@/commands/utility/invite/utils/links';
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
    `  Website: ${WEBSITE_URL}`,
    `  Discord: ${SUPPORT_SERVER_URL}`,
  ].join('\n');
}

export async function showBanner() {
  // ── Build content (no ANSI, plain text for log compatibility) ────────
  const title = `
      █████╗ ██╗██████╗  █████╗
     ██╔══██╗██║██╔══██╗██╔══██╗
     ███████║██║██████╔╝███████║
     ██╔══██║██║██╔══██╗██╔══██║
     ██║  ██║██║██║  ██║██║  ██║
     ╚═╝  ╚═╝╚═╝╚═╝  ╚═╝╚═╝  ╚═╝
       `;

  const content = `
🚀 Aira Bot
Developer: sm0kii
Website: ${WEBSITE_URL}
Discord: ${SUPPORT_SERVER_URL}
  `.trim();

  const box = boxen(`${title}\n${content}`, {
    padding: 1,
    margin: 1,
    borderStyle: 'round',
    borderColor: 'magenta',
    align: 'center',
  });

  // ── Production: plain-text banner via logger (stdout → Dozzle) ─
  if (env.NODE_ENV === 'production') {
    logger.info('\n' + plainBanner());
    return;
  }

  // ── Dev: fancy banner with gradient colors ───────────────────────────
  try {
    const { default: gradient } = await import('gradient-string');
    const titleGradient = gradient(['#ff00cc', '#3333ff']);

    const gradientTitle = titleGradient.multiline(`
        █████╗ ██╗██████╗  █████╗
       ██╔══██╗██║██╔══██╗██╔══██╗
       ███████║██║██████╔╝███████║
       ██╔══██║██║██╔══██╗██╔══██║
       ██║  ██║██║██║  ██║██║  ██║
       ╚═╝  ╚═╝╚═╝╚═╝  ╚═╝╚═╝  ╚═╝
       `);

    const coloredContent = [
      chalk.bold.white('🚀 Aira Bot'),
      chalk.gray('Developer: ') + chalk.white('sm0kii'),
      chalk.gray('Website: ') + chalk.cyan(WEBSITE_URL),
      chalk.gray('Discord: ') + chalk.blue(SUPPORT_SERVER_URL),
    ].join('\n');

    const devBox = boxen(`${gradientTitle}\n${coloredContent}`, {
      padding: 1,
      margin: 1,
      borderStyle: 'round',
      borderColor: 'magenta',
      align: 'center',
    });

    process.stdout.write(devBox + '\n');
  } catch {
    // Graceful fallback if gradient-string fails
    process.stdout.write(chalk.magenta(box) + '\n');
  }
}
