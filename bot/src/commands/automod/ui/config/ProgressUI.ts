import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

import { icons } from '@/utils/icons';

export function buildAutomodConfigProgressUI(client: any, step: number, user: any) {
  const steps = [
    'Initializing automod system...',
    'Applying protections...',
    'Finalizing setup...',
  ];

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder().addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `**- ${icons.loading} Automod Setup in Progress**`,
          ``,
          `> ${steps[step - 1] || 'Processing...'}`,
          ``,
          `\`Step ${step}/3\``,
        ].join('\n'),
      ),
    ),
  );
}
