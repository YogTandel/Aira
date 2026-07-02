import {
  ChannelType,
  ContainerBuilder,
  MessageFlags,
  PermissionFlagsBits,
  TextDisplayBuilder,
} from 'discord.js';

import { icons } from '@/utils/icons';
import { channelIdForEvent, getLoggerSettings, setLoggerSettings } from '@/logger/db/loggerDb';
import type { LoggerEventType } from '@/logger/types';
import { LOGGER_CHANNEL_META } from '@/logger/types';

export function buildLogCard(title: string, lines: string[]) {
  return new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      [`**- ${icons.logs} ${title}**`, ...lines.map((l) => `> ${l}`)].join('\n'),
    ),
  );
}

export async function sendGuildLog(
  guild: any,
  event: LoggerEventType,
  title: string,
  lines: string[],
) {
  const settings = await getLoggerSettings(guild.id);
  if (!settings.enabled) return;

  const channelId = channelIdForEvent(settings, event);
  if (!channelId) return;

  const channel = guild.channels.cache.get(channelId);
  if (!channel?.isTextBased()) return;

  const me = guild.members.me;
  if (!me?.permissionsIn(channel).has(PermissionFlagsBits.SendMessages)) return;

  await channel
    .send({
      components: [buildLogCard(title, lines)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    })
    .catch(() => undefined);
}

export async function autoGenerateLoggerChannels(guild: any) {
  const settings = await getLoggerSettings(guild.id);
  const me = guild.members.me;
  if (!me) throw new Error('Bot member not found.');

  let categoryId = settings.categoryId;
  const existingCategory = categoryId ? guild.channels.cache.get(categoryId) : null;

  if (!existingCategory || existingCategory.type !== ChannelType.GuildCategory) {
    const category = await guild.channels.create({
      name: 'Aira Log Setup',
      type: ChannelType.GuildCategory,
      permissionOverwrites: [
        {
          id: guild.roles.everyone.id,
          deny: [PermissionFlagsBits.ViewChannel],
        },
        {
          id: me.id,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.EmbedLinks,
            PermissionFlagsBits.AttachFiles,
          ],
        },
      ],
    });
    categoryId = category.id;
  }

  const updates: Record<string, string | null> = { categoryId };

  for (const meta of LOGGER_CHANNEL_META) {
    const existingId = settings[meta.key];
    const existing = existingId ? guild.channels.cache.get(existingId) : null;
    if (existing?.isTextBased()) {
      updates[meta.key] = existing.id;
      continue;
    }

    const created = await guild.channels.create({
      name: meta.channelName,
      type: ChannelType.GuildText,
      parent: categoryId,
      topic: `Aira ${meta.label}`,
      permissionOverwrites: [
        {
          id: guild.roles.everyone.id,
          deny: [PermissionFlagsBits.ViewChannel],
        },
        {
          id: me.id,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.EmbedLinks,
            PermissionFlagsBits.AttachFiles,
            PermissionFlagsBits.ReadMessageHistory,
          ],
        },
      ],
    });

    updates[meta.key] = created.id;
  }

  await setLoggerSettings(guild.id, {
    ...updates,
    enabled: true,
  } as any);

  return getLoggerSettings(guild.id);
}
