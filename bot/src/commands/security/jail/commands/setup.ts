import { icons } from '@/utils/icons';
import { logger } from '@/utils/logger';
import { MessageFlags, PermissionsBitField } from 'discord.js';

import { buildJailSetupUI } from '@/commands/security/jail/ui/setup/SetupUI';
import { buildJailSetupTimeoutUI } from '@/commands/security/jail/ui/setup/TimeoutUI';
import { buildJailSetupCancelledUI } from '@/commands/security/jail/ui/setup/CancelledUI';
import { buildJailSetupAlreadyUI } from '@/commands/security/jail/ui/setup/AlreadySetupUI';
import { buildErrorReply } from '@/commands/automod/ui/ErrorUI';

import { hasJailAccess } from '@/commands/security/jail/utils/jailPermission';
import { buildNoPermissionUI } from '@/commands/security/antinuke/ui/PunishmentUI';

import { getBotProfile } from '@/utils/getBotProfile';
import { handleJailSetupFlow } from '@/commands/security/jail/utils/setupFlow';

import { db } from '@/db';
import { eq } from 'drizzle-orm';
import { jailSettings } from '@/db/schema';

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
    return interaction.reply(
      buildErrorReply('Missing Permissions', 'I need: Manage Roles, Manage Channels'),
    );
  }

  const existing = await db
    .select()
    .from(jailSettings)
    .where(eq(jailSettings.guildId, interaction.guildId))
    .limit(1);

  if (existing.length > 0) {
    return interaction.reply({
      components: [
        buildJailSetupAlreadyUI(
          interaction.client,
          existing[0].jailRoleId ?? undefined,
          existing[0].jailChannelId ?? undefined,
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * NORMAL FLOW
   */
  await interaction.reply({
    components: [buildJailSetupUI(interaction.client, profile)],
    flags: MessageFlags.IsComponentsV2,
  });

  const msg = await interaction.fetchReply();
  let finished = false;

  const collector = msg.createMessageComponentCollector({ time: 180_000 });

  collector.on('collect', async (i: any) => {
    if (i.user.id !== interaction.user.id) {
      return i.reply(
        buildErrorReply('Not Authorized', 'Only the command executor can use this interaction'),
      );
    }

    if (i.customId === 'jail_setup_continue') {
      finished = true;
      collector.stop('completed');

      try {
        await handleJailSetupFlow(interaction, i);
      } catch (err) {
        logger.error('JAIL SETUP ERROR:', err);

        return i.editReply(buildErrorReply('Setup Failed', 'An error occurred while setting up'));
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

  if (!allowed) return message.reply(buildNoPermissionUI(message.author));

  if (!hasRequiredPermissions(message.guild)) {
    return message.reply(
      buildErrorReply('Missing Permissions', 'I need: Manage Roles, Manage Channels'),
    );
  }

  const existing = await db
    .select()
    .from(jailSettings)
    .where(eq(jailSettings.guildId, message.guildId))
    .limit(1);

  if (existing.length > 0) {
    return message.reply({
      components: [
        buildJailSetupAlreadyUI(
          message.client,
          existing[0].jailRoleId ?? undefined,
          existing[0].jailChannelId ?? undefined,
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * NORMAL FLOW
   */
  const msg = await message.reply({
    components: [buildJailSetupUI(message.client, profile)],
    flags: MessageFlags.IsComponentsV2,
  });

  let finished = false;

  const collector = msg.createMessageComponentCollector({ time: 180_000 });

  collector.on('collect', async (i: any) => {
    if (i.user.id !== message.author.id) {
      return i.reply(
        buildErrorReply('Not Authorized', 'Only the command executor can use this interaction'),
      );
    }

    if (i.customId === 'jail_setup_continue') {
      finished = true;
      collector.stop('completed');

      try {
        await handleJailSetupFlow(message, i);
      } catch (err) {
        logger.error('JAIL SETUP ERROR:', err);

        return i.editReply(buildErrorReply('Setup Failed', 'An error occurred while setting up'));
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
