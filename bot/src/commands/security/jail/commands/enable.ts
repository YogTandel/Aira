import { MessageFlags } from 'discord.js';

import { buildJailEnableNotSetupUI } from '@/commands/security/jail/ui/enable/NotSetupUI';
import { buildJailEnableSuccessUI } from '@/commands/security/jail/ui/enable/SuccessUI';
import { buildJailAlreadyEnabledUI } from '@/commands/security/jail/ui/enable/AlreadyEnabledUI';

import { db } from '@/db';
import { eq } from 'drizzle-orm';
import { jailSettings } from '@/db/schema';

/**
 * SLASH
 */
export async function execute(interaction: any) {
  const guildId = interaction.guildId;

  /**
   * FETCH FROM DB
   */
  const existing = await db
    .select()
    .from(jailSettings)
    .where(eq(jailSettings.guildId, guildId))
    .limit(1);

  /**
   * NOT SETUP
   */
  if (existing.length === 0) {
    return interaction.reply({
      components: [buildJailEnableNotSetupUI(interaction.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const config = existing[0];

  /**
   * MISSING ROLE/CHANNEL
   */
  if (!config.jailRoleId || !config.jailChannelId) {
    return interaction.reply({
      components: [buildJailEnableNotSetupUI(interaction.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * ALREADY ENABLED
   */
  if (config.enabled) {
    return interaction.reply({
      components: [buildJailAlreadyEnabledUI(interaction.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * ENABLE SYSTEM
   */
  await db
    .update(jailSettings)
    .set({
      enabled: true,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(jailSettings.guildId, guildId));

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

  const existing = await db
    .select()
    .from(jailSettings)
    .where(eq(jailSettings.guildId, guildId))
    .limit(1);

  if (existing.length === 0) {
    return message.reply({
      components: [buildJailEnableNotSetupUI(message.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const config = existing[0];

  if (!config.jailRoleId || !config.jailChannelId) {
    return message.reply({
      components: [buildJailEnableNotSetupUI(message.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  if (config.enabled) {
    return message.reply({
      components: [buildJailAlreadyEnabledUI(message.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  await db
    .update(jailSettings)
    .set({
      enabled: true,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(jailSettings.guildId, guildId));

  return message.reply({
    components: [buildJailEnableSuccessUI(message.client)],
    flags: MessageFlags.IsComponentsV2,
  });
}
