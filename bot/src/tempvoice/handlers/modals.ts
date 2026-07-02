import { actionPassword, actionSetLimit, actionSetName } from '@/tempvoice/actions';
import { getTempVoiceSession } from '@/tempvoice/db/tempvoiceDb';
import { requireOwnerSession } from '@/tempvoice/owner';
import { tvError } from '@/tempvoice/replies';

function resolveChannelId(interaction: any, raw: string | undefined) {
  if (!raw) return null;
  if (raw !== 'current') return raw;
  return interaction.member?.voice?.channelId ?? null;
}

export async function handleTempVoiceModal(interaction: any): Promise<boolean> {
  const id = interaction.customId;
  if (!id.startsWith('tv:modal:')) return false;

  const parts = id.split(':');
  const action = parts[2];
  const channelId = resolveChannelId(interaction, parts[3]);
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

  if (action === 'name') {
    const name = interaction.fields.getTextInputValue('name');
    const payload = await actionSetName(interaction.member, channel, session, name);
    await interaction.reply(payload);
    return true;
  }

  if (action === 'limit') {
    const raw = interaction.fields.getTextInputValue('limit');
    const limit = parseInt(raw, 10);
    if (Number.isNaN(limit)) {
      await interaction.reply(tvError('Enter a valid number.'));
      return true;
    }
    const payload = await actionSetLimit(channel, session, limit);
    await interaction.reply(payload);
    return true;
  }

  if (action === 'password') {
    const password = interaction.fields.getTextInputValue('password');
    const payload = await actionPassword(session, password);
    await interaction.reply(payload);
    return true;
  }

  return false;
}
