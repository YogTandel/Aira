import { MessageFlags, ChannelType } from 'discord.js';

import { db } from '@/db';
import { eq } from 'drizzle-orm';
import { jailSettings } from '@/db/schema';

import { buildErrorReply } from '@/commands/automod/ui/ErrorUI';
import { buildJailLogStatusUI } from '@/commands/security/jail/ui/log/StatusUI';
import { buildJailLogSuccessUI } from '@/commands/security/jail/ui/log/SuccessUI';
import { buildJailLogDisabledUI } from '@/commands/security/jail/ui/log/DisabledUI';
import { buildJailLogNotSetupUI } from '@/commands/security/jail/ui/log/NotSetupUI';

/**
 * GET SETTINGS
 */
async function getSettings(guildId: string) {
  const [row] = await db.select().from(jailSettings).where(eq(jailSettings.guildId, guildId));

  return row;
}

/**
 * SLASH
 */
export async function execute(interaction: any) {
  const guildId = interaction.guildId;
  const channel = interaction.options.getChannel('channel');
  const action = interaction.options.getString('action');

  const settings = await getSettings(guildId);

  /**
   * NOT SETUP
   */
  if (!settings?.jailRoleId || !settings?.jailChannelId) {
    return interaction.reply({
      components: [buildJailLogNotSetupUI(interaction.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * SET LOG CHANNEL
   */
  if (action === 'set') {
    if (!channel || channel.type !== ChannelType.GuildText) {
      return interaction.reply(
        buildErrorReply('Invalid Input', 'Please select a valid text channel'),
      );
    }

    await db
      .update(jailSettings)
      .set({
        logChannelId: channel.id,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(jailSettings.guildId, guildId));

    return interaction.reply({
      components: [buildJailLogSuccessUI(interaction.client, channel.id)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * DISABLE
   */
  if (action === 'disable') {
    await db
      .update(jailSettings)
      .set({
        logChannelId: null,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(jailSettings.guildId, guildId));

    return interaction.reply({
      components: [buildJailLogDisabledUI(interaction.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * STATUS (FRESH FETCH)
   */
  const fresh = await getSettings(guildId);

  return interaction.reply({
    components: [buildJailLogStatusUI(interaction.client, fresh?.logChannelId ?? undefined)],
    flags: MessageFlags.IsComponentsV2,
  });
}

/**
 * PREFIX
 */
export async function executePrefix(message: any, args: string[]) {
  const guildId = message.guildId;
  const settings = await getSettings(guildId);

  if (!settings?.jailRoleId || !settings?.jailChannelId) {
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

    if (!channel || channel.type !== ChannelType.GuildText) {
      return message.reply(buildErrorReply('Invalid Input', 'Please mention a valid text channel'));
    }

    await db
      .update(jailSettings)
      .set({
        logChannelId: channel.id,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(jailSettings.guildId, guildId));

    return message.reply({
      components: [buildJailLogSuccessUI(message.client, channel.id)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * DISABLE
   */
  if (sub === 'disable') {
    await db
      .update(jailSettings)
      .set({
        logChannelId: null,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(jailSettings.guildId, guildId));

    return message.reply({
      components: [buildJailLogDisabledUI(message.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * STATUS
   */
  const fresh = await getSettings(guildId);

  return message.reply({
    components: [buildJailLogStatusUI(message.client, fresh?.logChannelId ?? undefined)],
    flags: MessageFlags.IsComponentsV2,
  });
}
