import {
  actionBlock,
  actionInvite,
  actionKick,
  actionSetPrivacy,
  actionSetRegion,
  actionTransfer,
  actionTrust,
  actionUnblock,
  actionUntrust,
} from '@/tempvoice/actions';
import { getTempVoiceSession } from '@/tempvoice/db/tempvoiceDb';
import { requireOwnerSession } from '@/tempvoice/owner';
import { tvError } from '@/tempvoice/replies';
import type { PrivacyMode } from '@/tempvoice/types';

function resolveChannelId(interaction: any, raw: string | undefined) {
  if (!raw) return null;
  if (raw !== 'current') return raw;
  return interaction.member?.voice?.channelId ?? null;
}

export async function handleTempVoiceSelect(interaction: any): Promise<boolean> {
  const id = interaction.customId;
  if (!id.startsWith('tv:select:')) return false;

  const parts = id.split(':');
  const kind = parts[2];

  if (kind === 'privacy') {
    const channelId = resolveChannelId(interaction, parts[3]);
    const value = interaction.values[0] as PrivacyMode;
    if (!channelId) {
      await interaction.reply(tvError('Join your temporary voice channel first.'));
      return true;
    }
    const check = await requireOwnerSession(interaction.member, 'privacy');
    if (!check.ok) {
      await interaction.reply(check.reply);
      return true;
    }

    const channel = interaction.guild.channels.cache.get(channelId);
    if (!channel?.isVoiceBased()) {
      await interaction.reply(tvError('Channel not found.'));
      return true;
    }

    const session = await getTempVoiceSession(channelId);
    if (!session) {
      await interaction.reply(tvError('Session not found.'));
      return true;
    }

    const payload = await actionSetPrivacy(channel, session, value);
    await interaction.reply(payload);
    return true;
  }

  if (kind === 'region') {
    const channelId = resolveChannelId(interaction, parts[3]);
    const value = interaction.values[0];
    if (!channelId) {
      await interaction.reply(tvError('Join your temporary voice channel first.'));
      return true;
    }
    const check = await requireOwnerSession(interaction.member, 'region');
    if (!check.ok) {
      await interaction.reply(check.reply);
      return true;
    }

    const channel = interaction.guild.channels.cache.get(channelId);
    const session = await getTempVoiceSession(channelId);
    if (!channel?.isVoiceBased() || !session) {
      await interaction.reply(tvError('Channel not found.'));
      return true;
    }

    const payload = await actionSetRegion(channel, session, value);
    await interaction.reply(payload);
    return true;
  }

  if (kind === 'user') {
    const action = parts[3];
    const channelId = resolveChannelId(interaction, parts[4]);
    const userId = interaction.values[0];
    if (!channelId) {
      await interaction.reply(tvError('Join your temporary voice channel first.'));
      return true;
    }

    const check = await requireOwnerSession(interaction.member, action as any);
    if (!check.ok) {
      await interaction.reply(check.reply);
      return true;
    }

    const channel = interaction.guild.channels.cache.get(channelId);
    const session = await getTempVoiceSession(channelId);
    if (!channel?.isVoiceBased() || !session) {
      await interaction.reply(tvError('Channel not found.'));
      return true;
    }

    let payload;
    switch (action) {
      case 'trust':
        payload = await actionTrust(channel, session, userId);
        break;
      case 'untrust':
        payload = await actionUntrust(channel, session, userId);
        break;
      case 'block':
        payload = await actionBlock(channel, session, userId);
        break;
      case 'unblock':
        payload = await actionUnblock(channel, session, userId);
        break;
      case 'invite':
        payload = await actionInvite(interaction.member, userId, channel);
        break;
      case 'kick':
        payload = await actionKick(channel, session, userId, interaction.user.id);
        break;
      case 'transfer':
        payload = await actionTransfer(channel, session, userId);
        break;
      default:
        payload = tvError('Unknown action.');
    }

    await interaction.reply(payload);
    return true;
  }

  return false;
}
