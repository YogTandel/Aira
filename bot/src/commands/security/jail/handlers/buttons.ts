import { MessageFlags } from 'discord.js';

import { logger } from '@/utils/logger';
import { buildErrorReply, buildErrorUI } from '@/commands/automod/ui/ErrorUI';
import { getJailSetup } from '@/commands/security/jail/utils/getJailSetup';
import { performJail, JailActionError } from '@/commands/security/jail/utils/performJail';
import {
  clearPendingJail,
  getPendingJail,
  takePendingJail,
} from '@/commands/security/jail/utils/pendingJail';
import { buildJailSuccessUI } from '@/commands/security/jail/ui/add/SuccessUI';
import { buildJailTimeoutUI } from '@/commands/security/jail/ui/add/TimeoutUI';
import { buildJailNotSetupUI } from '@/commands/security/jail/ui/add/NotSetupUI';
import { buildJailCancelledUI } from '@/commands/security/jail/ui/add/CancelledUI';

const CONFIRM_PREFIX = 'jail_confirm:';
const CANCEL_PREFIX = 'jail_cancel:';

function parseTargetId(customId: string, prefix: string) {
  if (!customId.startsWith(prefix)) return null;
  const targetId = customId.slice(prefix.length);
  return targetId || null;
}

export async function handleJailButton(interaction: any) {
  if (!interaction.isButton?.()) return false;

  const customId = interaction.customId as string;
  const isConfirm = customId.startsWith(CONFIRM_PREFIX);
  const isCancel = customId.startsWith(CANCEL_PREFIX);
  const isLegacyConfirm = customId === 'confirm_jail';
  const isLegacyCancel = customId === 'cancel_jail';

  if (!isConfirm && !isCancel && !isLegacyConfirm && !isLegacyCancel) return false;

  const guild = interaction.guild;
  if (!guild) {
    await interaction.reply(
      buildErrorReply('Server Only', 'Jail can only be used in a server.'),
    );
    return true;
  }

  if (isLegacyConfirm || isLegacyCancel) {
    await interaction
      .update({
        components: [buildJailTimeoutUI(interaction.client, 'this user')],
        flags: MessageFlags.IsComponentsV2,
      })
      .catch(() => null);
    return true;
  }

  const targetId = parseTargetId(customId, isConfirm ? CONFIRM_PREFIX : CANCEL_PREFIX);
  if (!targetId) return false;

  const peek = getPendingJail(guild.id, interaction.user.id, targetId);

  if (!peek) {
    await interaction
      .reply(
        buildErrorReply(
          'Not Authorized',
          'Only the person who ran the jail command can use these buttons, or the confirm expired. Run the command again.',
        ),
      )
      .catch(() => null);
    return true;
  }

  if (peek.expiresAt < Date.now()) {
    clearPendingJail(guild.id, interaction.user.id, targetId);
    await interaction
      .update({
        components: [buildJailTimeoutUI(interaction.client, `<@${targetId}>`)],
        flags: MessageFlags.IsComponentsV2,
      })
      .catch(() => null);
    return true;
  }

  const pending = takePendingJail(guild.id, interaction.user.id, targetId);
  if (!pending) {
    await interaction
      .reply(
        buildErrorReply(
          'Confirm Expired',
          'Jail confirmation expired. Run the command again.',
        ),
      )
      .catch(() => null);
    return true;
  }

  if (isCancel) {
    await interaction
      .update({
        components: [buildJailCancelledUI(interaction.client, `<@${targetId}>`)],
        flags: MessageFlags.IsComponentsV2,
      })
      .catch(() => null);
    return true;
  }

  await interaction.deferUpdate();

  try {
    const member = await guild.members.fetch(targetId).catch(() => null);
    if (!member) {
      await interaction.editReply({
        components: [buildErrorUI('Member Not Found', 'That user is no longer in this server.')],
        flags: MessageFlags.IsComponentsV2,
      });
      return true;
    }

    const setup = await getJailSetup(guild);
    if (!setup) {
      await interaction.editReply({
        components: [buildJailNotSetupUI(interaction.client)],
        flags: MessageFlags.IsComponentsV2,
      });
      return true;
    }

    await performJail(
      guild,
      member,
      interaction.user,
      pending.reason,
      setup,
      interaction.client,
    );

    await interaction.editReply({
      components: [
        buildJailSuccessUI(interaction.client, member.user, pending.reason, interaction.user),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch (err) {
    logger.error('Jail failed:', err);
    const detail =
      err instanceof JailActionError
        ? err.message
        : (err as any)?.code === 50013
          ? 'Missing permission to edit that member. Move my role above theirs and put **Quarantine** under my highest role. Admin alone is not enough for role hierarchy.'
          : 'Could not jail that user. Check I have Manage Roles and Quarantine is below my highest role.';

    await interaction
      .editReply({
        components: [buildErrorUI('Jail Failed', detail)],
        flags: MessageFlags.IsComponentsV2,
      })
      .catch(() => null);
  }

  return true;
}
