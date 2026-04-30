import { MessageFlags } from 'discord.js';

import { db } from '@/db';
import { eq } from 'drizzle-orm';
import { extraOwners } from '@/db/schema';

import { icons } from '@/utils/icons';
import { buildExtraOwnerResetEmptyUI } from '@/commands/security/extraowner/ui/reset/EmptyUI';
import { buildExtraOwnerResetCancelUI } from '@/commands/security/extraowner/ui/reset/CancelUI';
import { buildExtraOwnerResetConfirmUI } from '@/commands/security/extraowner/ui/reset/ConfirmUI';
import { buildExtraOwnerResetSuccessUI } from '@/commands/security/extraowner/ui/reset/SuccessUI';
import { buildErrorReply } from '@/ui/ErrorUI';

/**
 * SLASH
 */
export async function execute(interaction: any) {
  const guild = interaction.guild;
  const guildId = guild.id;

  const data = await db.select().from(extraOwners).where(eq(extraOwners.guildId, guildId));

  /**
   * EMPTY
   */
  if (!data || data.length === 0) {
    return interaction.reply({
      components: [buildExtraOwnerResetEmptyUI(interaction.client, guild)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * SEND CONFIRM UI
   */
  await interaction.reply({
    components: [buildExtraOwnerResetConfirmUI(interaction.client, guild, interaction.user)],
    flags: MessageFlags.IsComponentsV2,
  });

  const msg = await interaction.fetchReply();
  let finished = false;

  const collector = msg.createMessageComponentCollector({ time: 120_000 });

  collector.on('collect', async (i: any) => {
    /**
     * ONLY COMMAND USER
     */
    if (i.user.id !== interaction.user.id) {
      return i.reply(
        buildErrorReply('Not Authorized', 'Only the command executor can use this interaction'),
      );
    }

    /**
     * CONFIRM
     */
    if (i.customId === 'extraowner_reset_confirm') {
      finished = true;
      collector.stop('confirmed');

      await db.delete(extraOwners).where(eq(extraOwners.guildId, guildId));

      return i.update({
        components: [buildExtraOwnerResetSuccessUI(i.client, guild, i.user)],
      });
    }

    /**
     * CANCEL
     */
    if (i.customId === 'extraowner_reset_cancel') {
      finished = true;
      collector.stop('cancelled');

      return i.update({
        components: [buildExtraOwnerResetCancelUI(i.client, guild, i.user)],
      });
    }
  });

  collector.on('end', async (_: any, reason: any) => {
    if (!finished && reason === 'time') {
      await msg.edit({
        components: [buildExtraOwnerResetCancelUI(interaction.client, guild, interaction.user)],
      });
    }
  });
}

/**
 * PREFIX
 */
export async function executePrefix(message: any) {
  const guild = message.guild;
  const guildId = guild.id;

  const data = await db.select().from(extraOwners).where(eq(extraOwners.guildId, guildId));

  if (!data || data.length === 0) {
    return message.reply({
      components: [buildExtraOwnerResetEmptyUI(message.client, guild)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * SEND CONFIRM UI
   */
  const msg = await message.reply({
    components: [buildExtraOwnerResetConfirmUI(message.client, guild, message.author)],
    flags: MessageFlags.IsComponentsV2,
  });

  let finished = false;

  const collector = msg.createMessageComponentCollector({ time: 120_000 });

  collector.on('collect', async (i: any) => {
    /**
     * ONLY COMMAND USER
     */
    if (i.user.id !== message.author.id) {
      return i.reply(
        buildErrorReply('Not Authorized', 'Only the command executor can use this interaction'),
      );
    }

    /**
     * CONFIRM
     */
    if (i.customId === 'extraowner_reset_confirm') {
      finished = true;
      collector.stop('confirmed');

      await db.delete(extraOwners).where(eq(extraOwners.guildId, guildId));

      return i.update({
        components: [buildExtraOwnerResetSuccessUI(i.client, guild, i.user)],
      });
    }

    /**
     * CANCEL
     */
    if (i.customId === 'extraowner_reset_cancel') {
      finished = true;
      collector.stop('cancelled');

      return i.update({
        components: [buildExtraOwnerResetCancelUI(i.client, guild, i.user)],
      });
    }
  });

  collector.on('end', async (_: any, reason: any) => {
    if (!finished && reason === 'time') {
      await msg.edit({
        components: [buildExtraOwnerResetCancelUI(message.client, guild, message.author)],
      });
    }
  });
}
