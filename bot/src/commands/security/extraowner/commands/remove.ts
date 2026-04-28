import { MessageFlags } from 'discord.js';

import { db } from '@/db';
import { eq, and } from 'drizzle-orm';
import { extraOwners } from '@/db/schema';

import { buildExtraOwnerNotAddedUI } from '@/commands/security/extraowner/ui/remove/NotAddedUI';
import { buildExtraOwnerRemoveSuccessUI } from '@/commands/security/extraowner/ui/remove/SuccessUI';
import { buildExtraOwnerRemoveInvalidUsageUI } from '@/commands/security/extraowner/ui/remove/InvalidUsageUI';

/**
 * SLASH
 */
export async function execute(interaction: any) {
  const guild = interaction.guild;
  const guildId = guild.id;

  const user = interaction.options.getUser('user');

  /**
   * INVALID USAGE
   */
  if (!user) {
    return interaction.reply({
      components: [buildExtraOwnerRemoveInvalidUsageUI(interaction.client, interaction.user)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * CHECK EXISTING
   */
  const existing = await db
    .select()
    .from(extraOwners)
    .where(and(eq(extraOwners.guildId, guildId), eq(extraOwners.userId, user.id)))
    .limit(1);

  /**
   * NOT ADDED
   */
  if (existing.length === 0) {
    return interaction.reply({
      components: [
        buildExtraOwnerNotAddedUI(interaction.client, guild, `<@${user.id}>`, interaction.user),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * DELETE
   */
  await db
    .delete(extraOwners)
    .where(and(eq(extraOwners.guildId, guildId), eq(extraOwners.userId, user.id)));

  /**
   * SUCCESS
   */
  return interaction.reply({
    components: [
      buildExtraOwnerRemoveSuccessUI(interaction.client, guild, `<@${user.id}>`, interaction.user),
    ],
    flags: MessageFlags.IsComponentsV2,
  });
}

/**
 * PREFIX
 */
export async function executePrefix(message: any) {
  const guild = message.guild;
  const guildId = guild.id;

  const user = message.mentions.users.first();

  /**
   * INVALID USAGE
   */
  if (!user) {
    return message.reply({
      components: [buildExtraOwnerRemoveInvalidUsageUI(message.client, message.author)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * CHECK EXISTING
   */
  const existing = await db
    .select()
    .from(extraOwners)
    .where(and(eq(extraOwners.guildId, guildId), eq(extraOwners.userId, user.id)))
    .limit(1);

  /**
   * NOT ADDED
   */
  if (existing.length === 0) {
    return message.reply({
      components: [
        buildExtraOwnerNotAddedUI(message.client, guild, `<@${user.id}>`, message.author),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * DELETE
   */
  await db
    .delete(extraOwners)
    .where(and(eq(extraOwners.guildId, guildId), eq(extraOwners.userId, user.id)));

  /**
   * SUCCESS
   */
  return message.reply({
    components: [
      buildExtraOwnerRemoveSuccessUI(message.client, guild, `<@${user.id}>`, message.author),
    ],
    flags: MessageFlags.IsComponentsV2,
  });
}
