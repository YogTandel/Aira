import type { ButtonInteraction, Client, GuildMember, TextChannel } from 'discord.js';
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
} from 'discord.js';

import {
  addEntry,
  createGiveaway,
  finishGiveaway,
  getActiveGiveaways,
  getExpiredGiveaways,
  getGiveaway,
  getGuildGiveaways,
  removeEntry,
} from '@/giveaway/db';
import { parseDuration } from '@/giveaway/duration';
import {
  buildGiveawayComponents,
  buildGiveawayEmbed,
  GIVEAWAY_ENTER_ID,
  GIVEAWAY_LEAVE_ID,
  GIVEAWAY_LIST_ID,
  sendGiveawayMessage,
} from '@/giveaway/embed';
import { meetsRequirement, pickWinners } from '@/giveaway/requirements';
import { buildGiveawayEntriesUI } from '@/giveaway/ui/buildEntriesUI';
import { buildSimpleReply, wrapV2 } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';
import { logger } from '@/utils/logger';

const REFRESH_MS = 60_000;
const ENDED_LIFETIME_MS = 4 * 24 * 60 * 60 * 1000;

let refreshTimer: ReturnType<typeof setInterval> | null = null;

export async function createGiveawayFlow(
  channel: TextChannel,
  opts: {
    prize: string;
    hostedBy: string;
    winnerCount: number;
    durationMs: number;
    embedImageUrl?: string | null;
    requirementType?: 'none' | 'invites' | 'roles';
    requirementValue?: string | null;
  },
) {
  const expiresAt = new Date(Date.now() + opts.durationMs).toISOString();
  const message = await sendGiveawayMessage(channel, {
    prize: opts.prize,
    hostedBy: opts.hostedBy,
    winnerCount: opts.winnerCount,
    expiresAt,
    embedImageUrl: opts.embedImageUrl,
    requirementType: opts.requirementType,
    requirementValue: opts.requirementValue,
  });

  await createGiveaway({
    messageId: message.id,
    guildId: channel.guildId,
    channelId: channel.id,
    prize: opts.prize,
    hostedBy: opts.hostedBy,
    winnerCount: opts.winnerCount,
    expiresAt,
    embedImageUrl: opts.embedImageUrl,
    requirementType: opts.requirementType,
    requirementValue: opts.requirementValue,
  });

  return message;
}

async function updateGiveawayEmbed(messageId: string, channel: TextChannel) {
  const gw = await getGiveaway(messageId);
  if (!gw) return;

  const msg = await channel.messages.fetch(messageId).catch(() => null);
  if (!msg) return;

  const embed = buildGiveawayEmbed(gw, gw.ended, gw.winners ?? []);
  await msg.edit({
    embeds: [embed],
    components: buildGiveawayComponents(gw.ended),
  });
}

export async function endGiveawayById(client: Client, messageId: string, reroll = false) {
  const gw = await getGiveaway(messageId);
  if (!gw) return null;
  if (gw.ended && !reroll) return gw;

  const winners = pickWinners(gw.entries, gw.winnerCount);
  await finishGiveaway(messageId, winners);

  const guild = await client.guilds.fetch(gw.guildId).catch(() => null);
  const channel = (await guild?.channels.fetch(gw.channelId).catch(() => null)) as TextChannel | null;
  if (channel?.isTextBased()) {
    await updateGiveawayEmbed(messageId, channel);
    if (winners.length) {
      await channel
        .send(`🎉 Congratulations ${winners.map((w) => `<@${w}>`).join(', ')}! You won **${gw.prize}**.`)
        .catch(() => null);
    }
  }

  return { ...gw, winners, ended: true };
}

export async function rerollGiveaway(client: Client, messageId: string) {
  const gw = await getGiveaway(messageId);
  if (!gw || !gw.ended) return null;

  const winners = pickWinners(gw.entries, gw.winnerCount);
  await finishGiveaway(messageId, winners);

  const guild = await client.guilds.fetch(gw.guildId).catch(() => null);
  const channel = (await guild?.channels.fetch(gw.channelId).catch(() => null)) as TextChannel | null;
  if (channel?.isTextBased()) {
    await updateGiveawayEmbed(messageId, channel);
    if (winners.length) {
      await channel
        .send(`🎉 Rerolled winners: ${winners.map((w) => `<@${w}>`).join(', ')}!`)
        .catch(() => null);
    }
  }

  return winners;
}

async function refreshGiveaways(client: Client) {
  const now = new Date().toISOString();

  let expired: Awaited<ReturnType<typeof getExpiredGiveaways>>;
  try {
    expired = await getExpiredGiveaways(now);
  } catch (err) {
    logger.error('[Giveaway] failed to query expired giveaways:', err);
    return;
  }

  for (const gw of expired) {
    try {
      await endGiveawayById(client, gw.messageId);
    } catch (err) {
      logger.error('[Giveaway] auto-end failed:', err);
    }
  }
}

export function initGiveawayManager(client: Client) {
  void refreshGiveaways(client);

  if (refreshTimer) clearInterval(refreshTimer);
  refreshTimer = setInterval(() => void refreshGiveaways(client), REFRESH_MS);

  logger.info('✅ Giveaway manager started');
}

export async function handleGiveawayButton(interaction: ButtonInteraction): Promise<boolean> {
  if (!interaction.message) return false;

  const gw = await getGiveaway(interaction.message.id);
  if (!gw || gw.ended) {
    if (
      interaction.customId === GIVEAWAY_ENTER_ID ||
      interaction.customId === GIVEAWAY_LIST_ID ||
      interaction.customId === GIVEAWAY_LEAVE_ID
    ) {
      await interaction.reply(
        buildSimpleReply(`${icons.info} This giveaway has ended.`, true),
      );
      return true;
    }
    return false;
  }

  if (interaction.customId === GIVEAWAY_LIST_ID) {
    await interaction.reply(
      wrapV2(buildGiveawayEntriesUI(gw.entries, gw.prize), true),
    );
    return true;
  }

  if (interaction.customId === GIVEAWAY_ENTER_ID) {
    const member = interaction.member as GuildMember;

    if (gw.entries.includes(interaction.user.id)) {
      await interaction.reply({
        content: 'Leave this giveaway?',
        components: [
          new ActionRowBuilder<ButtonBuilder>().addComponents(
            new ButtonBuilder()
              .setCustomId(GIVEAWAY_LEAVE_ID)
              .setLabel('Leave')
              .setStyle(ButtonStyle.Danger),
          ),
        ],
        flags: MessageFlags.Ephemeral,
      });
      return true;
    }

    const req = await meetsRequirement(member, gw);
    if (!req.ok) {
      await interaction.reply(buildSimpleReply(`${icons.cross} ${req.reason}`, true));
      return true;
    }

    await addEntry(gw.messageId, interaction.user.id);
    const channel = interaction.channel as TextChannel;
    await updateGiveawayEmbed(gw.messageId, channel);
    await interaction.reply(buildSimpleReply(`${icons.tick} You entered the giveaway!`, true));
    return true;
  }

  if (interaction.customId === GIVEAWAY_LEAVE_ID) {
    await removeEntry(gw.messageId, interaction.user.id);
    const channel = interaction.channel as TextChannel;
    await updateGiveawayEmbed(gw.messageId, channel);
    await interaction.update({
      content: `${icons.tick} You left the giveaway.`,
      components: [],
    });
    return true;
  }

  return false;
}

export { parseDuration, getActiveGiveaways, getGiveaway, getGuildGiveaways };
