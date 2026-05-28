import { ChannelType, Client, MessageFlags, PermissionsBitField } from 'discord.js';
import { Sentry } from '@/lib/sentry';
import { logger } from '@/utils/logger';
import { buildDMUI, buildOnboardingUI } from '@/ui/buildOnboardingUI';
import { sendErrorLog, sendGuildJoinLog, sendGuildLeaveLog } from '@/utils/webhookLogger';

export async function handleGuildCreate(client: Client, guild: any) {
  try {
    const owner = await guild.fetchOwner().catch(() => null);
    let inviter: any = null;

    try {
      const logs = await guild.fetchAuditLogs({
        limit: 5,
        type: 28,
      });

      const entry = logs.entries.first();
      if (entry) inviter = entry.executor;
    } catch {}

    const me = guild.members.me ?? (await guild.members.fetchMe().catch(() => null));

    const channel =
      guild.systemChannel ??
      guild.channels.cache.find((c: any) => {
        if (c.type !== ChannelType.GuildText) return false;
        if (!me) return false;

        const perms = c.permissionsFor(me);
        return perms?.has(PermissionsBitField.Flags.SendMessages);
      });

    if (channel && channel.isTextBased()) {
      try {
        await channel.send({
          components: buildOnboardingUI(client, guild),
          flags: MessageFlags.IsComponentsV2,
        });
      } catch (err: any) {
        logger.error('Onboarding send failed:', err?.rawError || err);
        await sendErrorLog(err, 'Onboarding Message Send Failed', client);
      }
    }

    if (owner) {
      await owner
        .send({
          components: buildDMUI(client, guild),
          flags: MessageFlags.IsComponentsV2,
        })
        .catch(() => {});
    }

    if (inviter && inviter.id !== owner?.id) {
      await inviter
        .send({
          components: buildDMUI(client, guild),
          flags: MessageFlags.IsComponentsV2,
        })
        .catch(() => {});
    }

    await sendGuildJoinLog(client, guild);
  } catch (err) {
    logger.error('Guild join error: ', err);
    Sentry.setContext('guild_join', {
      guildId: guild.id,
    });

    Sentry.captureException(err);
    await sendErrorLog(err, 'Guild Join Event', client);
  }
}

export async function handleGuildDelete(client: Client, guild: any) {
  try {
    await sendGuildLeaveLog(client, guild);
  } catch (err) {
    await sendErrorLog(err, 'Guild Leave Event', client);
  }
}
