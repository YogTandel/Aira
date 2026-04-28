import { MessageFlags } from 'discord.js';

import { db } from '@/db';
import { eq, and } from 'drizzle-orm';
import { extraOwners } from '@/db/schema';

import { buildExtraOwnerAddSuccessUI } from '@/commands/security/extraowner/ui/add/SuccessUI';
import { buildExtraOwnerAlreadyAddedUI } from '@/commands/security/extraowner/ui/add/AlreadyAddedUI';
import { buildExtraOwnerInvalidUsageUI } from '@/commands/security/extraowner/ui/add/InvalidUsageUI';

/**
 * SLASH
 */
export async function execute(interaction: any) {
  const guild = interaction.guild;
  const guildId = guild.id;

  const user = interaction.options.getUser('user');
  if (!user) {
    return interaction.reply({
      components: [buildExtraOwnerInvalidUsageUI(interaction.client, interaction.user)],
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

  if (existing.length > 0) {
    return interaction.reply({
      components: [
        buildExtraOwnerAlreadyAddedUI(interaction.client, guild, `<@${user.id}>`, interaction.user),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * INSERT
   */
  await db.insert(extraOwners).values({
    guildId,
    userId: user.id,
  });

  /**
   * SUCCESS
   */
  return interaction.reply({
    components: [
      buildExtraOwnerAddSuccessUI(interaction.client, guild, `<@${user.id}>`, interaction.user),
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
  if (!user) {
    return message.reply({
      components: [buildExtraOwnerInvalidUsageUI(message.client, message.author)],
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

  if (existing.length > 0) {
    return message.reply({
      components: [
        buildExtraOwnerAlreadyAddedUI(message.client, guild, `<@${user.id}>`, message.author),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * INSERT
   */
  await db.insert(extraOwners).values({
    guildId,
    userId: user.id,
  });

  /**
   * SUCCESS
   */
  return message.reply({
    components: [
      buildExtraOwnerAddSuccessUI(message.client, guild, `<@${user.id}>`, message.author),
    ],
    flags: MessageFlags.IsComponentsV2,
  });
}
