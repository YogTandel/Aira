import {
  ActionRowBuilder,
  ModalBuilder,
  StringSelectMenuBuilder,
  TextInputBuilder,
  TextInputStyle,
  UserSelectMenuBuilder,
} from 'discord.js';

import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import {
  actionClaim,
  actionCreateChat,
  actionDelete,
  actionToggleWaiting,
  buildInfoUI,
} from '@/tempvoice/actions';
import { getTempVoiceSession } from '@/tempvoice/db/tempvoiceDb';
import { requireOwnerSession } from '@/tempvoice/owner';
import { RTC_REGIONS } from '@/tempvoice/permissions';
import { tvError } from '@/tempvoice/replies';
import {
  acceptFromWaitingRoom,
  denyFromWaitingRoom,
} from '@/tempvoice/waitingRoom';
import { MessageFlags } from 'discord.js';

function parseTvId(customId: string) {
  const parts = customId.split(':');
  if (parts[0] !== 'tv') return null;
  return parts;
}

function resolveChannelId(interaction: any, raw: string | undefined) {
  if (!raw) return null;
  if (raw !== 'current') return raw;
  return interaction.member?.voice?.channelId ?? null;
}

async function replyPayload(interaction: any, payload: any) {
  if (interaction.replied || interaction.deferred) {
    return interaction.followUp(payload);
  }
  return interaction.reply(payload);
}

export async function handleTempVoiceButton(interaction: any): Promise<boolean> {
  const id = interaction.customId;
  if (!id.startsWith('tv:')) return false;

  const parts = parseTvId(id);
  if (!parts) return false;

  if (parts[1] === 'waiting' && (parts[2] === 'accept' || parts[2] === 'deny')) {
    const userId = parts[3];
    const channelId = parts[4];
    if (!interaction.guild || !channelId || !userId) {
      await interaction.reply(buildSimpleReply(`${icons.cross} Invalid button.`, true));
      return true;
    }

    const session = await getTempVoiceSession(channelId);
    if (!session || session.ownerId !== interaction.user.id) {
      await interaction.reply(buildSimpleReply(`${icons.cross} Only the owner can do that.`, true));
      return true;
    }

    const ok =
      parts[2] === 'accept'
        ? await acceptFromWaitingRoom(interaction.guild, session, userId)
        : await denyFromWaitingRoom(interaction.guild, session, userId);

    await interaction.reply(
      buildSimpleReply(
        ok
          ? `${icons.tick} ${parts[2] === 'accept' ? 'Accepted' : 'Denied'} <@${userId}>.`
          : `${icons.cross} Could not process that request.`,
        true,
      ),
    );
    return true;
  }

  const action = parts[1];
  const channelId = resolveChannelId(interaction, parts[2]);

  if (!interaction.guild || !channelId) {
    await interaction.reply(
      tvError('Join your temporary voice channel first, then use the panel buttons.'),
    );
    return true;
  }

  const session = await getTempVoiceSession(channelId);
  if (!session) {
    await interaction.reply(tvError('This temporary channel no longer exists.'));
    return true;
  }

  const channel = interaction.guild.channels.cache.get(channelId);
  if (!channel?.isVoiceBased()) {
    await interaction.reply(tvError('Channel not found.'));
    return true;
  }

  const member = interaction.member;
  const featureMap: Record<string, any> = {
    name: 'name',
    limit: 'limit',
    privacy: 'privacy',
    waiting: 'waiting',
    chat: 'chat',
    trust: 'trust',
    untrust: 'untrust',
    invite: 'invite',
    kick: 'kick',
    region: 'region',
    block: 'block',
    unblock: 'unblock',
    claim: 'claim',
    transfer: 'transfer',
    delete: 'delete',
  };

  const feature = featureMap[action];
  const check = await requireOwnerSession(
    member,
    feature,
    action === 'claim',
  );

  if (!check.ok) {
    await interaction.reply(check.reply);
    return true;
  }

  if (action === 'name') {
    const modal = new ModalBuilder()
      .setCustomId(`tv:modal:name:${channelId}`)
      .setTitle('Rename channel')
      .addComponents(
        new ActionRowBuilder<TextInputBuilder>().addComponents(
          new TextInputBuilder()
            .setCustomId('name')
            .setLabel('New channel name')
            .setStyle(TextInputStyle.Short)
            .setMaxLength(100)
            .setRequired(true),
        ),
      );
    await interaction.showModal(modal);
    return true;
  }

  if (action === 'limit') {
    const modal = new ModalBuilder()
      .setCustomId(`tv:modal:limit:${channelId}`)
      .setTitle('Set user limit')
      .addComponents(
        new ActionRowBuilder<TextInputBuilder>().addComponents(
          new TextInputBuilder()
            .setCustomId('limit')
            .setLabel('Limit (0 = unlimited)')
            .setStyle(TextInputStyle.Short)
            .setMaxLength(2)
            .setRequired(true),
        ),
      );
    await interaction.showModal(modal);
    return true;
  }

  if (action === 'privacy') {
    const select = new StringSelectMenuBuilder()
      .setCustomId(`tv:select:privacy:${channelId}`)
      .setPlaceholder('Choose privacy mode')
      .addOptions(
        { label: 'Public', value: 'public', description: 'Anyone can join' },
        { label: 'Locked', value: 'locked', description: 'Only trusted users + password' },
        { label: 'Hidden', value: 'hidden', description: 'Invisible to others' },
      );

    await interaction.reply({
      components: [new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(select)],
      flags: MessageFlags.Ephemeral,
    });
    return true;
  }

  if (action === 'region') {
    const select = new StringSelectMenuBuilder()
      .setCustomId(`tv:select:region:${channelId}`)
      .setPlaceholder('Choose voice region')
      .addOptions(
        RTC_REGIONS.map((r) => ({ label: r.label, value: r.value })),
      );

    await interaction.reply({
      components: [new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(select)],
      flags: MessageFlags.Ephemeral,
    });
    return true;
  }

  if (['trust', 'untrust', 'invite', 'kick', 'block', 'unblock', 'transfer'].includes(action)) {
    const select = new UserSelectMenuBuilder()
      .setCustomId(`tv:select:user:${action}:${channelId}`)
      .setPlaceholder('Select a user')
      .setMinValues(1)
      .setMaxValues(1);

    await interaction.reply({
      components: [new ActionRowBuilder<UserSelectMenuBuilder>().addComponents(select)],
      flags: MessageFlags.Ephemeral,
    });
    return true;
  }

  let payload;

  switch (action) {
    case 'waiting':
      payload = await actionToggleWaiting(member, channel, session);
      break;
    case 'chat':
      payload = await actionCreateChat(member, channel, session);
      break;
    case 'claim':
      payload = await actionClaim(member, channel, session);
      break;
    case 'delete':
      payload = await actionDelete(interaction.guild, channel, session);
      break;
    case 'info':
      await interaction.reply({
        components: [buildInfoUI(interaction.client, member, channel, session)],
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      });
      return true;
    default:
      payload = tvError('Unknown action.');
  }

  await replyPayload(interaction, payload);
  return true;
}
