import chalk from 'chalk';
import gradient from 'gradient-string';

const borderGradient = gradient(['#ff00cc', '#3333ff']);
// const borderGradient = gradient(['red', 'yellow', 'green', 'cyan', 'blue', 'magenta']);

export function showBanner() {
  const width = 52;

  const top = borderGradient('╔' + '═'.repeat(width) + '╗');
  const bottom = borderGradient('╚' + '═'.repeat(width) + '╝');

  const center = (text: string) => {
    const padding = width - text.length;
    const left = Math.floor(padding / 2);
    const right = padding - left;

    return (
      borderGradient('║') +
      ' '.repeat(left) +
      chalk.bold.white(text) +
      ' '.repeat(right) +
      borderGradient('║')
    );
  };

  console.log('\n' + top);
  console.log(center('Aira'));
  console.log(center('Developer: sm0kii'));
  console.log(center('Website: https://your-site.com'));
  console.log(center('Discord: https://discord.gg/your-server'));
  console.log(bottom + '\n');
}
