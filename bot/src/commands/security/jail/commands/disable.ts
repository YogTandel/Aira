import { MessageFlags } from 'discord.js';

import { buildJailDisableNotSetupUI } from '@/commands/security/jail/ui/disable/NotSetupUI';
import { buildJailDisableSuccessUI } from '@/commands/security/jail/ui/disable/SuccessUI';
import { buildJailAlreadyDisabledUI } from '@/commands/security/jail/ui/disable/AlreadyDisabledUI';

/**
 * SAME MEMORY STORE AS ENABLE
 */
const enabledGuilds = new Set<string>();

/**
 * CHECK SETUP
 */
function getJailSetup(guild: any) {
  const role = guild.roles.cache.find((r: any) => r.name === 'Quarantine');
  const channel = guild.channels.cache.find((c: any) => c.name === 'jail');

  if (!role || !channel) return null;

  return { role, channel };
}

/**
 * SLASH
 */
export async function execute(interaction: any) {
  const guildId = interaction.guildId;

  /**
   * CHECK SETUP
   */
  const setup = getJailSetup(interaction.guild);
  if (!setup) {
    return interaction.reply({
      components: [buildJailDisableNotSetupUI(interaction.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * ALREADY DISABLED
   */
  if (!enabledGuilds.has(guildId)) {
    return interaction.reply({
      components: [buildJailAlreadyDisabledUI(interaction.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * DISABLE SYSTEM
   */
  enabledGuilds.delete(guildId);

  return interaction.reply({
    components: [buildJailDisableSuccessUI(interaction.client)],
    flags: MessageFlags.IsComponentsV2,
  });
}

/**
 * PREFIX
 */
export async function executePrefix(message: any) {
  const guildId = message.guildId;

  const setup = getJailSetup(message.guild);
  if (!setup) {
    return message.reply({
      components: [buildJailDisableNotSetupUI(message.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  if (!enabledGuilds.has(guildId)) {
    return message.reply({
      components: [buildJailAlreadyDisabledUI(message.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  enabledGuilds.delete(guildId);

  return message.reply({
    components: [buildJailDisableSuccessUI(message.client)],
    flags: MessageFlags.IsComponentsV2,
  });
}
