import { Guild, TextChannel, VoiceChannel } from 'discord.js';

import { saveTempVoiceSession } from '@/tempvoice/db/tempvoiceDb';
import type { TempVoiceGuildSettings, TempVoiceSession } from '@/tempvoice/types';
import { buildInterfacePayload } from '@/commands/tempvoice/ui/buildInterface';
import { logger } from '@/utils/logger';

async function resolveInterfaceChannel(
  guild: Guild,
  voiceChannel: VoiceChannel,
  settings: TempVoiceGuildSettings,
): Promise<TextChannel | VoiceChannel> {
  if (settings.panelChannelId) {
    const panel = guild.channels.cache.get(settings.panelChannelId);
    if (panel?.isTextBased()) return panel as TextChannel;
  }

  const fallbackText = guild.channels.cache.find(
    (c) =>
      c.isTextBased() &&
      (c as any).type !== 13 && // avoid stage-like channels if present
      typeof (c as any).send === 'function',
  );
  if (fallbackText) return fallbackText as TextChannel;

  return voiceChannel;
}

export async function postInterfaceMessage(
  guild: Guild,
  voiceChannel: VoiceChannel,
  session: TempVoiceSession,
  settings: TempVoiceGuildSettings,
) {
  // Session panel should always go to that temp VC chat to avoid stacking in global panel channels.
  const target = voiceChannel;
  const richPayload = buildInterfacePayload(session.channelId, true);
  const plainPayload = buildInterfacePayload(session.channelId, false);

  try {
    const msg = await target.send({
      files: richPayload.files,
      components: richPayload.components,
      flags: richPayload.flags,
    });

    session.interfaceMessageId = msg.id;
    await saveTempVoiceSession(session);
    return msg;
  } catch (err: any) {
    logger.warn(
      `[TempVoice] Interface send with attachment failed in guild ${guild.id} channel ${target.id}: ${err?.message ?? err}`,
    );

    // Fallback 1: no image, keep emoji buttons
    try {
      const msg = await target.send({
        components: richPayload.components,
        flags: richPayload.flags,
      });
      session.interfaceMessageId = msg.id;
      await saveTempVoiceSession(session);
      return msg;
    } catch (fallbackErr: any) {
      logger.warn(
        `[TempVoice] Interface send without attachment failed in guild ${guild.id} channel ${target.id}: ${fallbackErr?.message ?? fallbackErr}`,
      );

      // Fallback 2: no image + no custom emojis (invalid emoji IDs can reject the whole payload)
      try {
        const msg = await target.send({
          components: plainPayload.components,
          flags: plainPayload.flags,
        });
        session.interfaceMessageId = msg.id;
        await saveTempVoiceSession(session);
        return msg;
      } catch (plainErr: any) {
        logger.error(
          `[TempVoice] Interface send (plain buttons) failed in guild ${guild.id} channel ${target.id}: ${plainErr?.message ?? plainErr}`,
        );

        // Fallback 3: plain text-only guidance so user still gets a visible message
        try {
          await target.send({
            content:
              `Temp Voice controls for <#${voiceChannel.id}> could not render button panel in this channel.\n` +
              `Use \`/tempvoice help\` and slash commands as fallback, then run \`/tempvoice interface\` after fixing channel permissions.`,
          });
        } catch {
          // ignore final fallback failure
        }
      }

      logger.error(
        `[TempVoice] Interface send failed in guild ${guild.id} channel ${target.id}`,
      );
      return null;
    }
  }
}

async function findExistingGlobalPanel(channel: TextChannel, botId: string) {
  const recent = await channel.messages.fetch({ limit: 30 }).catch(() => null);
  if (!recent) return null;

  return (
    recent.find((m) => {
      if (m.author.id !== botId) return false;
      if (!m.components?.length) return false;
      return m.components.some((row: any) =>
        Array.isArray(row?.components) &&
        row.components.some(
          (component: any) =>
            typeof component.customId === 'string' &&
            component.customId.startsWith('tv:') &&
            component.customId.endsWith(':current'),
        ),
      );
    }) ?? null
  );
}

export async function postGlobalInterfacePanel(
  guild: Guild,
  settings: TempVoiceGuildSettings,
) {
  if (!settings.panelChannelId) return null;
  const panel = guild.channels.cache.get(settings.panelChannelId);
  if (!panel?.isTextBased()) return null;

  const channel = panel as TextChannel;
  const richPayload = buildInterfacePayload('current', true);
  const plainPayload = buildInterfacePayload('current', false);

  try {
    const existing = await findExistingGlobalPanel(channel, guild.members.me?.id ?? '');
    if (existing) {
      const edited = await existing.edit({
        files: richPayload.files,
        components: richPayload.components,
        flags: richPayload.flags,
      });
      return edited;
    }

    return await channel.send({
      files: richPayload.files,
      components: richPayload.components,
      flags: richPayload.flags,
    });
  } catch (err: any) {
    logger.warn(
      `[TempVoice] Global panel send with attachment failed in guild ${guild.id} channel ${channel.id}: ${err?.message ?? err}`,
    );
    try {
      const existing = await findExistingGlobalPanel(channel, guild.members.me?.id ?? '');
      if (existing) {
        const edited = await existing.edit({
          components: plainPayload.components,
          flags: plainPayload.flags,
        });
        return edited;
      }
      return await channel.send({
        components: plainPayload.components,
        flags: plainPayload.flags,
      });
    } catch (fallbackErr: any) {
      logger.error(
        `[TempVoice] Global panel send failed in guild ${guild.id} channel ${channel.id}: ${fallbackErr?.message ?? fallbackErr}`,
      );
      return null;
    }
  }
}

export async function updateInterfaceMessage(
  guild: Guild,
  session: TempVoiceSession,
  settings: TempVoiceGuildSettings,
) {
  if (!session.interfaceMessageId) return;

  const voiceChannel = guild.channels.cache.get(session.channelId) as VoiceChannel | undefined;
  if (!voiceChannel) return;

  const target = await resolveInterfaceChannel(guild, voiceChannel, settings);
  const message = await target.messages.fetch(session.interfaceMessageId).catch(() => null);
  if (!message) return;

  const richPayload = buildInterfacePayload(session.channelId, true);
  const plainPayload = buildInterfacePayload(session.channelId, false);
  await message
    .edit({
      files: richPayload.files,
      components: richPayload.components,
      flags: richPayload.flags,
    })
    .catch(async () =>
      message.edit({
        components: plainPayload.components,
        flags: plainPayload.flags,
      }),
    );
}
