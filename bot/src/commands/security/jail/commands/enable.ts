import { MessageFlags } from 'discord.js';

import { buildJailEnableNotSetupUI } from '@/commands/security/jail/ui/enable/NotSetupUI';
import { buildJailEnableSuccessUI } from '@/commands/security/jail/ui/enable/SuccessUI';
import { buildJailAlreadyEnabledUI } from '@/commands/security/jail/ui/enable/AlreadyEnabledUI';

/**
 * TEMP STATE (NO DB YET)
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
      components: [buildJailEnableNotSetupUI(interaction.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * ALREADY ENABLED
   */
  if (enabledGuilds.has(guildId)) {
    return interaction.reply({
      components: [buildJailAlreadyEnabledUI(interaction.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * ENABLE SYSTEM
   */
  enabledGuilds.add(guildId);

  return interaction.reply({
    components: [buildJailEnableSuccessUI(interaction.client)],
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
      components: [buildJailEnableNotSetupUI(message.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  if (enabledGuilds.has(guildId)) {
    return message.reply({
      components: [buildJailAlreadyEnabledUI(message.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  enabledGuilds.add(guildId);

  return message.reply({
    components: [buildJailEnableSuccessUI(message.client)],
    flags: MessageFlags.IsComponentsV2,
  });
}
