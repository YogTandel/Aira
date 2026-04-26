import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildJailEnableSuccessUI(client: any) {
  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**- ${icons.tick} Jail System Enabled**`,
            ``,
            `> Jail system has been enabled successfully.`,
            ``,
            `- **Status:** System Active`,
            `- **Jail Role:** <:checkmark:1385128153675989054> Configured`,
            `- **Jail Channel:** <:checkmark:1385128153675989054> Configured`,
            ``,
            `> -# Users can now be jailed using \`jail @user\``,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(
        new ThumbnailBuilder().setURL(client.user.displayAvatarURL({ size: 512 })),
      ),
  );
}
