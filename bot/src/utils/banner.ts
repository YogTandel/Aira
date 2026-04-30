import boxen from 'boxen';
import chalk from 'chalk';
import gradient from 'gradient-string';

const titleGradient = gradient(['#ff00cc', '#3333ff']);

export function showBanner() {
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
