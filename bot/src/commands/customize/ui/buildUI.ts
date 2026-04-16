import {
  Client,
  ContainerBuilder,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

export function buildcustomizeContainer(client: Client, data: any, title: string) {
  const timestamp = Math.floor(Date.now() / 1000);

  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`## ${title}`),
          new TextDisplayBuilder().setContent(
            [
              `> **Name:** ${data.botName || client.user?.username}`,
              `> **Avatar:** ${data.avatarUrl ? `[Click](${data.avatarUrl})` : 'Default'}`,
              `> **Banner:** ${data.bannerUrl ? `[Click](${data.bannerUrl})` : 'None'}`,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(
          new ThumbnailBuilder().setURL(
            data.avatarUrl || client.user?.displayAvatarURL({ size: 256 }),
          ),
        ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small).setDivider(true),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`-# Customize Profile Update <t:${timestamp}:F>`),
    );
}
