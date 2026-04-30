import { icons } from '@/utils/icons';
import { ContainerBuilder, TextDisplayBuilder } from 'discord.js';

const STEPS = [
  'Initializing system...',
  'Enabling Anti Spam...',
  'Enabling Mention Spam...',
  'Enabling Bad Words Filter...',
  'Enabling Anti Links...',
  'Finalizing configuration...',
];

export function buildAutomodConfigProgressUI(client: any, step: number, user: any) {
  const lines: string[] = [`**- ${icons.automod} Automod Setup**`, ``];

  for (let i = 0; i < STEPS.length; i++) {
    if (i + 1 < step) {
      // Already completed
      lines.push(`> ${icons.tick} ~~${STEPS[i]}~~`);
    } else if (i + 1 === step) {
      // Currently running
      lines.push(`> ${icons.loading} ${STEPS[i]}`);
    }
    // Future steps are hidden until reached
  }

  lines.push(``);
  lines.push(`\`Step ${step}/${STEPS.length}\``);

  return new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(lines.join('\n')),
  );
}
