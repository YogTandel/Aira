import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildJailInvalidUsageUI(client: any, user: any, prefix: string) {
  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `**- ${icons.warn} Invalid Usage**`,
              `> Please mention a **valid user** to continue.`,
              ``,
              `> You can also provide a reason.`,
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
          `> \`${prefix}jail @user\` → Basic jail`,
          `> \`${prefix}jail @user Spamming\` → With reason`,
          `> \`${prefix}jail @user Breaking rules\` → Multi-word reason`,
          ``,
          `**- Aliases:**`,
          `> \`quarantine\`, \`q\``,
        ].join('\n'),
      ),
    );
}
