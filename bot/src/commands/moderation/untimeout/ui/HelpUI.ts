import { ContainerBuilder, SectionBuilder, TextDisplayBuilder } from 'discord.js';
import { icons } from '@/utils/icons';

export function buildUntimeoutHelpUI(client: any, guild: any, user: any) {
  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**- ${icons.others} Remove Timeout**`,
            ``,
            `> Usage: \`/untimeout <user> [reason]\``,
            `> Prefix: \`!untimeout <user> [reason]\``,
            ``,
            `**- Available Options:**`,
            `> • \`user\` - User to remove timeout from (required)`,
            `> • \`reason\` - Reason for removing timeout (optional)`,
            ``,
            `**- Example:**`,
            `> \`/untimeout @username\``,
            `> \`/untimeout @username reason:Appealed ban\``,
            `> \`!untimeout @username\``,
            `> \`!untimeout @username Appealed ban\``,
          ].join('\n'),
        ),
      ),
  );
}
