import {
  ContainerBuilder,
  MessageFlags,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';
import { icons } from '@/utils/icons';
import { SCAM_ACCENT, formatTimeoutLabel, type ScamAction } from './constants';

export type FlagNoticeInput = {
  userId: string;
  userTag?: string;
  channelId: string;
  action: ScamAction;
  timeoutMs: number;
  deleteLatencySec: number;
  imageUrl: string | null;
  detailed?: boolean;
  reason?: 'phash' | 'ocr';
  detail?: string | null;
  messageId?: string | null;
  guildId?: string;
};

function summaryLine(input: FlagNoticeInput): string {
  const userMention = `<@${input.userId}>`;
  const channelMention = `<#${input.channelId}>`;
  const latency = input.deleteLatencySec.toFixed(2);
  if (input.action === 'timeout') {
    return `The user ${userMention} has been timed out for **${formatTimeoutLabel(input.timeoutMs)}** and the message in ${channelMention} was deleted in **${latency} seconds**.`;
  }
  return `The user ${userMention} has been softbanned and the message in ${channelMention} was deleted in **${latency} seconds**.`;
}

export function buildFlagNotice(input: FlagNoticeInput) {
  const thumbUrl = input.imageUrl;
  const title = `${icons.warn} **Flagged Scam Image**`;

  let section = new SectionBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(title),
    new TextDisplayBuilder().setContent(summaryLine(input)),
  );

  if (thumbUrl) {
    try {
      section = section.setThumbnailAccessory(new ThumbnailBuilder().setURL(thumbUrl));
    } catch {
      /* ignore bad url */
    }
  }

  const container = new ContainerBuilder()
    .setAccentColor(SCAM_ACCENT)
    .addSectionComponents(section);

  if (input.detailed) {
    const lines = [
      `**- Details**`,
      `> Match: \`${input.reason ?? 'unknown'}\``,
    ];
    if (input.detail) lines.push(`> Info: \`${input.detail.slice(0, 180)}\``);
    lines.push(`> User ID: \`${input.userId}\``);
    if (input.messageId) lines.push(`> Message ID: \`${input.messageId}\``);
    if (input.guildId && input.channelId && input.messageId) {
      lines.push(
        `> Jump: https://discord.com/channels/${input.guildId}/${input.channelId}/${input.messageId}`,
      );
    }
    if (input.imageUrl) lines.push(`> Image: ${input.imageUrl}`);

    container
      .addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
      )
      .addTextDisplayComponents(new TextDisplayBuilder().setContent(lines.join('\n')));
  }

  return {
    components: [container],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] as const },
  };
}
