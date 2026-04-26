import { icons } from '@/utils/icons';
import { MessageFlags } from 'discord.js';

import { buildJailLogStatusUI } from '@/commands/security/jail/ui/log/StatusUI';
import { buildJailLogSuccessUI } from '@/commands/security/jail/ui/log/SuccessUI';
import { buildJailLogDisabledUI } from '@/commands/security/jail/ui/log/DisabledUI';
import { buildJailLogNotSetupUI } from '@/commands/security/jail/ui/log/NotSetupUI';

/**
 * TEMP STORE (NO DB YET)
 */
const jailLogChannels = new Map<string, string>();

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
  const channel = interaction.options.getChannel('channel');
  const action = interaction.options.getString('action'); // set / disable / status

  const setup = getJailSetup(interaction.guild);
  if (!setup) {
    return interaction.reply({
      components: [buildJailLogNotSetupUI(interaction.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * SET LOG CHANNEL
   */
  if (action === 'set' && channel) {
    jailLogChannels.set(guildId, channel.id);

    return interaction.reply({
      components: [buildJailLogSuccessUI(interaction.client, channel.id)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * DISABLE
   */
  if (action === 'disable') {
    jailLogChannels.delete(guildId);

    return interaction.reply({
      components: [buildJailLogDisabledUI(interaction.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * STATUS
   */
  const existing = jailLogChannels.get(guildId);

  return interaction.reply({
    components: [buildJailLogStatusUI(interaction.client, existing)],
    flags: MessageFlags.IsComponentsV2,
  });
}

/**
 * PREFIX
 */
export async function executePrefix(message: any, args: string[]) {
  const guildId = message.guildId;

  const setup = getJailSetup(message.guild);
  if (!setup) {
    return message.reply({
      components: [buildJailLogNotSetupUI(message.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const sub = args[0];

  /**
   * SET
   */
  if (sub === 'set') {
    const channel = message.mentions.channels.first();
    if (!channel) return message.reply(`${icons.cross} Mention a channel.`);

    jailLogChannels.set(guildId, channel.id);

    return message.reply({
      components: [buildJailLogSuccessUI(message.client, channel.id)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * DISABLE
   */
  if (sub === 'disable') {
    jailLogChannels.delete(guildId);

    return message.reply({
      components: [buildJailLogDisabledUI(message.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * STATUS
   */
  const existing = jailLogChannels.get(guildId);

  return message.reply({
    components: [buildJailLogStatusUI(message.client, existing)],
    flags: MessageFlags.IsComponentsV2,
  });
}
