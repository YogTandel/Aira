import {
  ContainerBuilder,
  EmbedBuilder,
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
  MessageFlags,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
  type GuildMember,
  type GuildTextBasedChannel,
  type MessageCreateOptions,
  type PartialGuildMember,
} from 'discord.js';

import type { GreetingMessageConfig } from '@/greeting/types';
import { isHexColor, isValidHttpUrl, parseGreetingText, resolveDynamicUrl } from '@/greeting/format';
import { logger } from '@/utils/logger';

type GreetingMember = GuildMember | PartialGuildMember;

export function buildGreetingPayload(
  member: GreetingMember,
  config: GreetingMessageConfig,
): MessageCreateOptions | null {
  if (config.type === 'simple') {
    const content = parseGreetingText(config.content, member);
    if (!content?.trim()) return null;
    return { content };
  }

  if (config.type === 'container') {
    const container = new ContainerBuilder();
    const title = parseGreetingText(config.title || 'Welcome', member);
    container.addTextDisplayComponents(new TextDisplayBuilder().setContent(`### ${title}`));
    container.addSeparatorComponents(
      new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small).setDivider(true),
    );

    const description = parseGreetingText(
      config.description || `Welcome to ${member.guild.name}!`,
      member,
    );
    const thumbnailUrl = resolveDynamicUrl(config.thumbnail, member);

    if (thumbnailUrl && isValidHttpUrl(thumbnailUrl)) {
      container.addSectionComponents(
        new SectionBuilder()
          .addTextDisplayComponents(new TextDisplayBuilder().setContent(description))
          .setThumbnailAccessory(new ThumbnailBuilder().setURL(thumbnailUrl)),
      );
    } else {
      container.addTextDisplayComponents(new TextDisplayBuilder().setContent(description));
    }

    const imageUrl = resolveDynamicUrl(config.image, member);
    if (imageUrl && isValidHttpUrl(imageUrl)) {
      container.addSeparatorComponents(
        new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small).setDivider(true),
      );
      container.addMediaGalleryComponents(
        new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(imageUrl)),
      );
    }

    const content = config.content ? parseGreetingText(config.content, member) : undefined;
    return {
      content: content || undefined,
      components: [container],
      flags: MessageFlags.IsComponentsV2,
    };
  }

  const content = config.content ? parseGreetingText(config.content, member) : undefined;
  const embed = new EmbedBuilder()
    .setAuthor({
      name: member.user.tag,
      iconURL: member.user.displayAvatarURL({ size: 128 }),
    })
    .setTimestamp();

  if (config.color && isHexColor(config.color)) {
    embed.setColor(config.color as `#${string}`);
  }

  if (config.title) embed.setTitle(parseGreetingText(config.title, member));
  if (config.description) embed.setDescription(parseGreetingText(config.description, member));
  if (config.footer) embed.setFooter({ text: parseGreetingText(config.footer, member) });

  const thumbnail = resolveDynamicUrl(config.thumbnail, member);
  if (thumbnail && isValidHttpUrl(thumbnail)) embed.setThumbnail(thumbnail);

  const image = resolveDynamicUrl(config.image, member);
  if (image && isValidHttpUrl(image)) embed.setImage(image);

  const hasEmbed =
    config.title ||
    config.description ||
    config.footer ||
    (thumbnail && isValidHttpUrl(thumbnail)) ||
    (image && isValidHttpUrl(image));

  if (!content && !hasEmbed) return null;
  if (!hasEmbed) return { content };

  return { content, embeds: [embed] };
}

export async function sendGreetingMessage(
  channel: GuildTextBasedChannel,
  member: GreetingMember,
  config: GreetingMessageConfig,
) {
  const me = channel.guild.members.me;
  if (!me) return;

  const perms = channel.permissionsFor(me);
  if (!perms?.has(['ViewChannel', 'SendMessages'])) return;
  if (config.type === 'embed' && !perms.has('EmbedLinks')) return;

  const payload = buildGreetingPayload(member, config);
  if (!payload) return;

  try {
    const message = await channel.send(payload);
    if (config.autoDelete > 0) {
      setTimeout(() => {
        if (message.deletable) message.delete().catch(() => {});
      }, config.autoDelete * 1000);
    }
  } catch (err) {
    logger.error('[Greeting] Failed to send message:', err);
  }
}
