import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder } from 'discord.js';

export function buildRoleProgressUI(action: string, roleName: string, count: number) {
  return new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      [
        `${icons.loading} **${action} role \`${roleName}\`**`,
        ``,
        `> Processing ${count} members...`,
        `> This may take a few moments.`,
      ].join('\n'),
    ),
  );
}
