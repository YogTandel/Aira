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

function formatWorkerInviteLine(row: FleetWorkerInviteRow) {
  const status = row.inGuild ? `${icons.tick} In server` : `${icons.cross} Not in server`;
  const link = row.inviteUrl
    ? `\n> ${row.inviteUrl}`
    : '\n> _(Invite link unavailable — check worker bot IDs in config.)_';

  return `• **${row.label}** — ${status}${link}`;
}

function buildFleetInviteButtons(inviteRows: FleetWorkerInviteRow[]) {
  return inviteRows
    .map((row) => {
      if (!row.inviteUrl) return null;
      return new ButtonBuilder()
        .setLabel(`Invite ${row.label}`)
        .setStyle(ButtonStyle.Link)
        .setURL(row.inviteUrl);
    })
    .filter((btn): btn is ButtonBuilder => Boolean(btn));
}

function attachInviteButtons(container: ContainerBuilder, buttons: ButtonBuilder[]) {
  if (!buttons.length) return;

  container.addSeparatorComponents(
    new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
  );

  for (let i = 0; i < buttons.length; i += 5) {
    container.addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(...buttons.slice(i, i + 5)),
    );
  }
}

export function buildFleetInvitePayload(options: {
  inviteRows: FleetWorkerInviteRow[];
  ephemeral?: boolean;
}) {
  const { inviteRows, ephemeral = true } = options;

  if (!inviteRows.length) {
    const container = new ContainerBuilder().addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `${icons.cross} No fleet worker bots are configured on this manager bot.`,
      ),
    );

    return {
      components: [container],
      flags: ephemeral
        ? MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
        : MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    };
  }

  const missing = inviteRows.filter((row) => !row.inGuild);
  const lines = [
    `${icons.music} **Fleet worker invite links**`,
    '',
    'Invite **Player 1, 2, or 3** to unlock extra music slots. At least one worker is required for fleet setup.',
    '',
    ...inviteRows.map((row) => formatWorkerInviteLine(row)),
    '',
    '> Workers need **View Channels**, **Connect**, **Speak**, and **Set Voice Channel Status**.',
  ];

  if (!missing.length) {
    lines.push('', `${icons.tick} All configured workers are already in this server.`);
  }

  const container = new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(lines.join('\n')),
  );

  const buttonRows = missing.length ? missing : inviteRows;
  attachInviteButtons(container, buildFleetInviteButtons(buttonRows));

  return {
    components: [container],
    flags: ephemeral
      ? MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
      : MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] },
  };
}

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
    lines.push('', '- **Invite worker bots** (buttons or links below):');
    for (const row of missing) {
      lines.push(formatWorkerInviteLine(row));
    }
    lines.push(
      '',
      '> Workers need **View Channels**, **Connect**, **Speak**, and **Set Voice Channel Status**.',
    );
  } else if (inviteRows.length) {
    lines.push('', `${icons.tick} All configured players are in this server.`);
  }

  const container = new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(lines.join('\n')),
  );

  attachInviteButtons(container, buildFleetInviteButtons(missing));

  return {
    components: [container],
    flags: ephemeral
      ? MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
      : MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] },
  };
}

export function buildFleetSetupMissingWorkersPayload(options: {
  inviteRows: FleetWorkerInviteRow[];
  ephemeral?: boolean;
}) {
  const { inviteRows, ephemeral = true } = options;

  const lines = [
    `${icons.cross} **Invite at least one fleet worker** before running fleet setup.`,
    '',
    'This is **`/music fleet setup`** only (multi-bot).',
    'For the **single music card**, use **`/music setup`** instead — no workers needed.',
    '',
    'Fleet mode needs **Main Aira** plus **Player 1, 2, or 3** in this server.',
    '',
    '- **Worker bots not in server:**',
    ...inviteRows.map((row) => formatWorkerInviteLine(row)),
    '',
    '> Invite any one worker below, then run `/music fleet setup` again.',
    '> Workers need **View Channels**, **Connect**, **Speak**, and **Set Voice Channel Status**.',
  ];

  const container = new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(lines.join('\n')),
  );

  attachInviteButtons(container, buildFleetInviteButtons(inviteRows));

  return {
    components: [container],
    flags: ephemeral
      ? MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
      : MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] },
  };
}
