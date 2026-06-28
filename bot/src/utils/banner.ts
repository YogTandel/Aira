import boxen from 'boxen';
import chalk from 'chalk';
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
Website: https://your-site.com
Discord: https://discord.gg/DgVYYukE83
  `.trim();

  const box = boxen(`${title}\n${content}`, {
    padding: 1,
    margin: 1,
    borderStyle: 'round',
    borderColor: 'magenta',
    align: 'center',
  });

  // ── Production: send plain-text banner via logger so Better Stack sees it ─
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
      chalk.gray('Website: ') + chalk.cyan('https://your-site.com'),
      chalk.gray('Discord: ') + chalk.blue('https://discord.gg/DgVYYukE83'),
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
