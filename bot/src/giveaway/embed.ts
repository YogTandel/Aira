import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  time,
  type TextChannel,
} from 'discord.js';

import type { GiveawayRow } from '@/giveaway/db';

export const GIVEAWAY_ENTER_ID = 'giveaway-enter';
export const GIVEAWAY_LIST_ID = 'giveaway-list';
export const GIVEAWAY_LEAVE_ID = 'giveaway-leave';

export function buildGiveawayEmbed(gw: Partial<GiveawayRow> & { prize: string; hostedBy: string; winnerCount: number; expiresAt: string; entries?: string[] }, ended = false, winners: string[] = []) {
  const endsAt = new Date(gw.expiresAt);
  const entryCount = gw.entries?.length ?? 0;

  let requirementLine = '';
  if (gw.requirementType === 'invites' && gw.requirementValue) {
    requirementLine = `\n**Requirement:** ${gw.requirementValue}+ invites`;
  } else if (gw.requirementType === 'roles' && gw.requirementValue) {
    requirementLine = `\n**Requirement:** <@&${gw.requirementValue}>`;
  }

  const desc = ended
    ? [
        `Hosted by <@${gw.hostedBy}>`,
        winners.length
          ? `**Winners:** ${winners.map((w) => `<@${w}>`).join(', ')}`
          : '**Winners:** No valid entries',
        `**Entries:** ${entryCount}`,
      ].join('\n')
    : [
        `Ends ${time(endsAt, 'R')} (${time(endsAt, 'F')})`,
        `Hosted by <@${gw.hostedBy}>`,
        `**Winners:** ${gw.winnerCount}`,
        `**Entries:** ${entryCount}`,
        requirementLine,
      ]
      .filter(Boolean)
      .join('\n');

  const embed = new EmbedBuilder()
    .setTitle(ended ? `${gw.prize} — Ended` : `${gw.prize}`)
    .setDescription(desc)
    .setColor(ended ? 0xed4245 : 0x5865f2)
    .setTimestamp(endsAt);

  if (gw.embedImageUrl) embed.setImage(gw.embedImageUrl);

  return embed;
}

export function buildGiveawayComponents(ended = false) {
  if (ended) return [];

  return [
    new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId(GIVEAWAY_ENTER_ID)
        .setLabel('Enter')
        .setEmoji('🎉')
        .setStyle(ButtonStyle.Primary),
      new ButtonBuilder()
        .setCustomId(GIVEAWAY_LIST_ID)
        .setLabel('Entries')
        .setStyle(ButtonStyle.Secondary),
    ),
  ];
}

export async function sendGiveawayMessage(
  channel: TextChannel,
  data: {
    prize: string;
    hostedBy: string;
    winnerCount: number;
    expiresAt: string;
    embedImageUrl?: string | null;
    requirementType?: string;
    requirementValue?: string | null;
  },
) {
  const embed = buildGiveawayEmbed({ ...data, entries: [] });
  return channel.send({
    embeds: [embed],
    components: buildGiveawayComponents(false),
  });
}
