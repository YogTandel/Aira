import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildUnjailInvalidUsageUI(user: any, prefix: string) {
  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `**- ${icons.warn} Invalid Usage**`,
              `> Please mention a **valid user** to release from jail.`,
              ``,
              `> This command removes a user from quarantine.`,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(user.displayAvatarURL({ size: 512 }))),
    )

    .addSeparatorComponents()

    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `**- Usage Examples:**`,
          `> \`${prefix}unjail @user\` → Release user`,
          `> \`${prefix}unjail @user\` → Removes quarantine role`,
          ``,
          `**- Aliases:**`,
          `> \`unjail\`, \`unquarantine\`, \`uq\``,
        ].join('\n'),
      ),
    );
}
