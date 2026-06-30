import { icons } from '@/utils/icons';
import {
  ContainerBuilder,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

import { PURGE_TYPE_LABELS, type PurgeType } from '@/commands/moderation/purge/utils/filters';

export function buildPurgeSuccessUI(
  client: any,
  guild: any,
  type: PurgeType,
  deletedCount: number,
  requested: number,
  channel: any,
  targetUser?: any,
) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  const lines = [
    `${icons.tick} **Purge Complete**`,
    ``,
    `> **Filter:** ${PURGE_TYPE_LABELS[type]}`,
    `> **Deleted:** \`${deletedCount}\` / \`${requested}\` messages`,
    `> **Channel:** <#${channel.id}>`,
  ];

  if (targetUser) {
    lines.push(`> **User:** <@${targetUser.id}>`);
  }

  if (deletedCount < requested) {
    lines.push(
      ``,
      `> ${icons.info} Fewer messages matched than requested, or some were older than 14 days.`,
    );
  }

  lines.push(``, `-# Messages older than 14 days cannot be bulk deleted.`);

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(new TextDisplayBuilder().setContent(lines.join('\n')))
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}

export function buildPurgeErrorUI(client: any, guild: any, title: string, detail: string) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [`${icons.cross} **${title}**`, ``, `> ${detail}`].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
