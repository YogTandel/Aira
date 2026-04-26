import { icons } from '@/utils/icons';
import { logger } from '@/utils/logger';
import { MessageFlags, PermissionsBitField } from 'discord.js';

import { buildJailSetupUI } from '@/commands/security/jail/ui/setup/SetupUI';
import { buildJailSetupTimeoutUI } from '@/commands/security/jail/ui/setup/TimeoutUI';
import { buildJailSetupCancelledUI } from '@/commands/security/jail/ui/setup/CancelledUI';

import { hasJailAccess } from '@/commands/security/jail/utils/jailPermission';
import { buildNoPermissionUI } from '@/commands/security/antinuke/ui/PunishmentUI';

import { getBotProfile } from '@/utils/getBotProfile';
import { handleJailSetupFlow } from '@/commands/security/jail/utils/setupFlow';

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
 * SLASH
 */
export async function execute(interaction: any) {
  const allowed = await hasJailAccess(interaction);
  const profile = await getBotProfile(interaction.guildId);

  if (!allowed) {
    return interaction.reply({
      ...buildNoPermissionUI(interaction.user),
      flags: MessageFlags.Ephemeral,
    });
  }

  if (!hasRequiredPermissions(interaction.guild)) {
    return interaction.reply({
      content: `${icons.cross} Missing permissions: Manage Roles / Channels`,
      flags: MessageFlags.Ephemeral,
    });
  }

  await interaction.reply({
    components: [buildJailSetupUI(interaction.client, profile)],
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
     * CONTINUE
     */
    if (i.customId === 'jail_setup_continue') {
      finished = true;
      collector.stop('completed');

      try {
        await handleJailSetupFlow(interaction, i);
      } catch (err) {
        logger.error('JAIL SETUP ERROR:', err);

        return i.editReply({
          content: `${icons.cross} Setup failed.`,
          components: [],
        });
      }
    }

    /**
     * CANCEL
     */
    if (i.customId === 'jail_setup_cancel') {
      finished = true;
      collector.stop('cancelled');

      return i.update({
        components: [buildJailSetupCancelledUI(i.client, i.user)],
      });
    }
  });

  /**
   * TIMEOUT
   */
  collector.on('end', async (_: any, reason: any) => {
    if (!finished && reason === 'time') {
      await msg.edit({
        components: [buildJailSetupTimeoutUI(interaction.client, interaction.user)],
      });
    }
  });
}

/**
 * PREFIX
 */
export async function executePrefix(message: any) {
  const allowed = await hasJailAccess(message);
  const profile = await getBotProfile(message.guildId);

  if (!allowed) {
    return message.reply(buildNoPermissionUI(message.author));
  }

  if (!hasRequiredPermissions(message.guild)) {
    return message.reply(`${icons.cross} Missing permissions`);
  }

  const msg = await message.reply({
    components: [buildJailSetupUI(message.client, profile)],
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

    if (i.customId === 'jail_setup_continue') {
      finished = true;
      collector.stop('completed');

      try {
        await handleJailSetupFlow(message, i);
      } catch (err) {
        logger.error('JAIL SETUP ERROR:', err);

        return i.editReply({
          content: `${icons.cross} Setup failed.`,
          components: [],
        });
      }
    }

    if (i.customId === 'jail_setup_cancel') {
      finished = true;
      collector.stop('cancelled');

      return i.update({
        components: [buildJailSetupCancelledUI(i.client, i.user)],
      });
    }
  });

  collector.on('end', async (_: any, reason: any) => {
    if (!finished && reason === 'time') {
      await msg.edit({
        components: [buildJailSetupTimeoutUI(message.client, message.author)],
      });
    }
  });
}
