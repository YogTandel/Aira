import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  MessageFlags,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
} from 'discord.js';

import { icons } from '@/utils/icons';
import type { FleetWorkerInviteRow } from '@/music/fleet/inviteLinks';

export function buildFleetSetupCompletePayload(options: {
  panelChannelMention: string;
  categoryNote: string;
  inviteRows: FleetWorkerInviteRow[];
  ephemeral?: boolean;
}) {
  const { panelChannelMention, categoryNote, inviteRows, ephemeral = true } = options;

  const missing = inviteRows.filter((row) => !row.inGuild);
  const ready = inviteRows.filter((row) => row.inGuild);

  const lines = [
    `${icons.tick} **Fleet panel ready** in ${panelChannelMention}${categoryNote}.`,
    '',
    `${icons.music} **Main Aira** controls the panel and slot 0.`,
  ];

  if (ready.length) {
    lines.push('', '- **In this server:**');
    for (const row of ready) {
      lines.push(`• ${icons.tick} ${row.label}`);
    }
  }

  if (missing.length) {
    lines.push('', '- **Invite worker bots** (use the buttons below):');
    for (const row of missing) {
      lines.push(`• ${icons.cross} ${row.label} — not in server yet`);
    }
    lines.push('', '> Workers need **View Channels**, **Connect**, **Speak**, and **Set Voice Channel Status**.');
  } else if (inviteRows.length) {
    lines.push('', `${icons.tick} All configured players are in this server.`);
  }

  const container = new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(lines.join('\n')),
  );

  const inviteButtons = missing
    .map((row) => {
      if (!row.inviteUrl) return null;
      return new ButtonBuilder()
        .setLabel(`Invite ${row.label}`)
        .setStyle(ButtonStyle.Link)
        .setURL(row.inviteUrl);
    })
    .filter((btn): btn is ButtonBuilder => Boolean(btn));

  if (inviteButtons.length) {
    container.addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    );

    for (let i = 0; i < inviteButtons.length; i += 5) {
      container.addActionRowComponents(
        new ActionRowBuilder<ButtonBuilder>().addComponents(...inviteButtons.slice(i, i + 5)),
      );
    }
  }

  return {
    components: [container],
    flags: ephemeral
      ? MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
      : MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] },
  };
}
