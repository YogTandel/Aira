import { icons } from '@/utils/icons';
import { logger } from '@/utils/logger';
import { MessageFlags, PermissionsBitField } from 'discord.js';

import { buildJailResetUI } from '@/commands/security/jail/ui/reset/ResetUI';
import { buildJailResetTimeoutUI } from '@/commands/security/jail/ui/reset/TimeoutUI';
import { buildJailResetCancelledUI } from '@/commands/security/jail/ui/reset/CancelledUI';

import { hasJailAccess } from '@/commands/security/jail/utils/jailPermission';
import { handleJailResetFlow } from '@/commands/security/jail/utils/resetFlow';

/**
 * CHECK BOT PERMISSIONS
 */
function hasRequiredPermissions(guild: any) {
  const me = guild.members.me;

  return me.permissions.has([
    PermissionsBitField.Flags.ManageRoles,
    PermissionsBitField.Flags.ManageChannels,
  ]);
}

/**
 * SLASH COMMAND
 */
export async function execute(interaction: any) {
  const allowed = await hasJailAccess(interaction);

  /**
   * USER PERMISSION CHECK
   */
  if (!allowed) {
    return interaction.reply({
      content: `${icons.cross} No permission.`,
      flags: MessageFlags.Ephemeral,
    });
  }

  /**
   * BOT PERMISSION CHECK
   */
  if (!hasRequiredPermissions(interaction.guild)) {
    return interaction.reply({
      content: `${icons.cross} Missing permissions: Manage Roles / Channels`,
      flags: MessageFlags.Ephemeral,
    });
  }

  /**
   * SHOW RESET UI
   */
  await interaction.reply({
    components: [buildJailResetUI(interaction.client, interaction.user)],
    flags: MessageFlags.IsComponentsV2,
  });

  const msg = await interaction.fetchReply();
  let finished = false;

  const collector = msg.createMessageComponentCollector({
    time: 180_000,
  });

  collector.on('collect', async (i: any) => {
    if (i.user.id !== interaction.user.id) {
      return i.reply({
        content: `${icons.cross} You cannot use this interaction.`,
        flags: MessageFlags.Ephemeral,
      });
    }

    /**
     * CONFIRM RESET
     */
    if (i.customId === 'jail_reset_confirm') {
      finished = true;
      collector.stop('completed');

      try {
        await handleJailResetFlow(interaction, i);
      } catch (err) {
        logger.error('JAIL RESET ERROR:', err);

        return i.editReply({
          content: `${icons.cross} Reset failed.`,
          components: [],
        });
      }
    }

    /**
     * CANCEL RESET
     */
    if (i.customId === 'jail_reset_cancel') {
      finished = true;
      collector.stop('cancelled');

      return i.update({
        components: [buildJailResetCancelledUI(i.client, i.user)],
      });
    }
  });

  /**
   * TIMEOUT
   */
  collector.on('end', async (_: any, reason: any) => {
    if (!finished && reason === 'time') {
      try {
        await msg.edit({
          components: [buildJailResetTimeoutUI(interaction.client, interaction.user)],
        });
      } catch {}
    }
  });
}

/**
 * PREFIX COMMAND
 */
export async function executePrefix(message: any) {
  const allowed = await hasJailAccess(message);

  /**
   * USER PERMISSION CHECK
   */
  if (!allowed) {
    return message.reply(`${icons.cross} No permission.`);
  }

  /**
   * BOT PERMISSION CHECK
   */
  if (!hasRequiredPermissions(message.guild)) {
    return message.reply(`${icons.cross} Missing permissions: Manage Roles / Channels`);
  }

  /**
   * SHOW RESET UI
   */
  const msg = await message.reply({
    components: [buildJailResetUI(message.client, message.author)],
    flags: MessageFlags.IsComponentsV2,
  });

  let finished = false;

  const collector = msg.createMessageComponentCollector({
    time: 180_000,
  });

  collector.on('collect', async (i: any) => {
    if (i.user.id !== message.author.id) {
      return i.reply({
        content: `${icons.cross} You cannot use this interaction.`,
        flags: MessageFlags.Ephemeral,
      });
    }

    /**
     * CONFIRM RESET
     */
    if (i.customId === 'jail_reset_confirm') {
      finished = true;
      collector.stop('completed');

      try {
        await handleJailResetFlow(message, i);
      } catch (err) {
        logger.error('JAIL RESET ERROR:', err);

        return i.editReply({
          content: `${icons.cross} Reset failed.`,
          components: [],
        });
      }
    }

    /**
     * CANCEL RESET
     */
    if (i.customId === 'jail_reset_cancel') {
      finished = true;
      collector.stop('cancelled');

      return i.update({
        components: [buildJailResetCancelledUI(i.client, i.user)],
      });
    }
  });

  /**
   * TIMEOUT
   */
  collector.on('end', async (_: any, reason: any) => {
    if (!finished && reason === 'time') {
      try {
        await msg.edit({
          components: [buildJailResetTimeoutUI(message.client, message.author)],
        });
      } catch {}
    }
  });
}
