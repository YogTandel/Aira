import { ChannelType, MessageFlags } from 'discord.js';

import { buildNoPermissionUI } from '@/commands/security/antinuke/ui/PunishmentUI';
import { hasHoneypotAccess } from '@/commands/security/honeypot/utils/honeypotPermission';
import {
  CUSTOM_IDS,
  DEFAULT_TRAP_CHANNEL_NAME,
  isHoneypotUnbanId,
  parseHoneypotUnbanUserId,
} from '@/security/honeypot/constants';
import { refreshTrapMessage } from '@/security/honeypot/refreshTrap';
import { buildHoneypotSetupUI } from '@/security/honeypot/setupUI';
import { getHoneypotSettings, upsertHoneypotSettings } from '@/security/honeypot/settings';
import { buildTrapMessagePayload } from '@/security/honeypot/trapMessage';
import { logger } from '@/utils/logger';

async function refreshSetup(interaction: any) {
  const ui = await buildHoneypotSetupUI(interaction.client, interaction.user, interaction.guild);
  await interaction.editReply(ui);
}

async function ensureTrapChannel(guild: any, existingId: string | null) {
  if (existingId) {
    const existing =
      guild.channels.cache.get(existingId) ??
      (await guild.channels.fetch(existingId).catch(() => null));
    if (existing) return existing;
  }

  return guild.channels.create({
    name: DEFAULT_TRAP_CHANNEL_NAME,
    type: ChannelType.GuildText,
    reason: 'Honeypot trap channel',
  });
}

export async function handleHoneypotButton(interaction: any): Promise<boolean> {
  if (!interaction.isButton?.()) return false;
  const id = interaction.customId as string;

  if (id === CUSTOM_IDS.moderatedCount) {
    const settings = interaction.guild
      ? await getHoneypotSettings(interaction.guild.id)
      : null;
    await interaction.reply({
      content: settings
        ? `🍯 This honeypot has triggered **${settings.triggerCount.toLocaleString()}** time(s).`
        : '🍯 Honeypot trigger counter.',
      flags: MessageFlags.Ephemeral,
    });
    return true;
  }

  if (isHoneypotUnbanId(id)) {
    if (!interaction.guild) return true;
    const userId = parseHoneypotUnbanUserId(id);
    if (!userId) return true;

    if (!(await hasHoneypotAccess(interaction))) {
      await interaction.reply({
        ...buildNoPermissionUI(interaction.user),
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      });
      return true;
    }

    try {
      await interaction.deferReply({ ephemeral: true });
      await interaction.guild.members.unban(userId, `Unbanned via honeypot by ${interaction.user.tag}`);
      await interaction.editReply({ content: `Unbanned <@${userId}>.` });
    } catch (err) {
      await interaction.editReply({
        content: `Could not unban: ${(err as Error).message}`,
      }).catch(() => null);
    }
    return true;
  }

  if (id !== CUSTOM_IDS.toggle && id !== CUSTOM_IDS.preview) return false;
  if (!interaction.guild) return true;

  if (!(await hasHoneypotAccess(interaction))) {
    await interaction.reply({
      ...buildNoPermissionUI(interaction.user),
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
    return true;
  }

  try {
    if (id === CUSTOM_IDS.preview) {
      const settings = await getHoneypotSettings(interaction.guild.id);
      await interaction.reply({
        ...buildTrapMessagePayload(settings.action, settings.triggerCount),
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      });
      return true;
    }

    await interaction.deferUpdate();
    const settings = await getHoneypotSettings(interaction.guild.id);

    if (settings.enabled) {
      await upsertHoneypotSettings(interaction.guild.id, { enabled: false });
    } else {
      const channel = await ensureTrapChannel(interaction.guild, settings.channelId);
      const next = await upsertHoneypotSettings(interaction.guild.id, {
        enabled: true,
        channelId: channel.id,
        // Softban is the default for newly enabled servers (replaces old kick/none).
        action: settings.action === 'disabled' ? 'softban' : settings.action,
      });
      await refreshTrapMessage(interaction.guild, next);
    }

    await refreshSetup(interaction);
  } catch (err) {
    logger.error(`[Honeypot] toggle button: ${(err as Error).message}`);
  }
  return true;
}
