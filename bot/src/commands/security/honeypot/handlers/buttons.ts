import { ChannelType, MessageFlags } from 'discord.js';

import { buildNoPermissionUI } from '@/commands/security/antinuke/ui/PunishmentUI';
import { hasHoneypotAccess } from '@/commands/security/honeypot/utils/honeypotPermission';
import { CUSTOM_IDS, DEFAULT_TRAP_CHANNEL_NAME } from '@/security/honeypot/constants';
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
    const existing = guild.channels.cache.get(existingId) ?? (await guild.channels.fetch(existingId).catch(() => null));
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
  const id = interaction.customId;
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
      await interaction.reply({
        ...buildTrapMessagePayload(),
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      });
      return true;
    }

    await interaction.deferUpdate();
    const settings = await getHoneypotSettings(interaction.guild.id);

    if (settings.enabled) {
      await upsertHoneypotSettings(interaction.guild.id, { enabled: false });
    } else {
      if (!settings.logChannelId) {
        await refreshSetup(interaction);
        return true;
      }

      const channel = await ensureTrapChannel(interaction.guild, settings.channelId);
      const posted = await channel.send(buildTrapMessagePayload()).catch(() => null);

      await upsertHoneypotSettings(interaction.guild.id, {
        enabled: true,
        channelId: channel.id,
        messageId: posted?.id ?? settings.messageId,
      });
    }

    await refreshSetup(interaction);
  } catch (err) {
    logger.error(`[Honeypot] toggle button: ${(err as Error).message}`);
  }
  return true;
}
