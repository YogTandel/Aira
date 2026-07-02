import path from 'path';
import {
  ActionRowBuilder,
  AttachmentBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  MediaGalleryBuilder,
  MessageFlags,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
} from 'discord.js';

import { tvIcons, type TvButtonKey } from '@/tempvoice/icons';

const BUTTON_ORDER: TvButtonKey[] = [
  'name',
  'limit',
  'privacy',
  'waiting',
  'chat',
  'trust',
  'untrust',
  'invite',
  'kick',
  'region',
  'block',
  'unblock',
  'claim',
  'transfer',
  'delete',
];

const LABELS: Record<TvButtonKey, string> = {
  name: 'Name',
  limit: 'Limit',
  privacy: 'Privacy',
  waiting: 'Waiting',
  chat: 'Chat',
  trust: 'Trust',
  untrust: 'Untrust',
  invite: 'Invite',
  kick: 'Kick',
  region: 'Region',
  block: 'Block',
  unblock: 'Unblock',
  claim: 'Claim',
  transfer: 'Transfer',
  delete: 'Delete',
};

function tvButton(action: TvButtonKey, channelId: string, withEmoji = true) {
  const icon = tvIcons[action];
  const button = new ButtonBuilder()
    .setCustomId(`tv:${action}:${channelId}`)
    .setStyle(ButtonStyle.Secondary)
    .setLabel(LABELS[action]);

  if (withEmoji) {
    button.setEmoji({ id: icon.id, name: icon.name });
  }

  return button;
}

export function buildInterfaceRows(channelId = 'current', withEmoji = true) {
  const rows: ActionRowBuilder<ButtonBuilder>[] = [];

  for (let i = 0; i < BUTTON_ORDER.length; i += 5) {
    const slice = BUTTON_ORDER.slice(i, i + 5);
    rows.push(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        ...slice.map((action) => tvButton(action, channelId, withEmoji)),
      ),
    );
  }

  return rows;
}

export function buildInterfacePayload(channelId = 'current', withEmoji = true) {
  const canvasPath = path.join(__dirname, '..', 'assets', 'canvas.png');
  const attachment = new AttachmentBuilder(canvasPath, { name: 'tempvoice-interface.png' });

  const container = new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      [
        `## TempVoice Interface`,
        `This interface can be used to manage temporary voice channels.`,
        `More options are available with \`/tempvoice\` commands.`,
      ].join('\n'),
    ),
  );
  container
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems({
        media: { url: 'attachment://tempvoice-interface.png' },
      }),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`Press the buttons below to use the interface.`),
    );

  return {
    files: [attachment],
    flags: MessageFlags.IsComponentsV2 as const,
    components: [container, ...buildInterfaceRows(channelId, withEmoji)],
  };
}
