import { MessageFlags } from 'discord.js';

import { buildJailDisableSuccessUI } from '@/commands/security/jail/ui/disable/SuccessUI';
import { buildJailDisableNotSetupUI } from '@/commands/security/jail/ui/disable/NotSetupUI';
import { buildJailAlreadyDisabledUI } from '@/commands/security/jail/ui/disable/AlreadyDisabledUI';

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
      components: [buildJailDisableNotSetupUI(interaction.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const config = existing[0];

  /**
   * ALREADY DISABLED
   */
  if (!config.enabled) {
    return interaction.reply({
      components: [buildJailAlreadyDisabledUI(interaction.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * DISABLE SYSTEM
   */
  await db
    .update(jailSettings)
    .set({
      enabled: false,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(jailSettings.guildId, guildId));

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

  const existing = await db
    .select()
    .from(jailSettings)
    .where(eq(jailSettings.guildId, guildId))
    .limit(1);

  if (existing.length === 0) {
    return message.reply({
      components: [buildJailDisableNotSetupUI(message.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const config = existing[0];

  if (!config.enabled) {
    return message.reply({
      components: [buildJailAlreadyDisabledUI(message.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  await db
    .update(jailSettings)
    .set({
      enabled: false,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(jailSettings.guildId, guildId));

  return message.reply({
    components: [buildJailDisableSuccessUI(message.client)],
    flags: MessageFlags.IsComponentsV2,
  });
}
