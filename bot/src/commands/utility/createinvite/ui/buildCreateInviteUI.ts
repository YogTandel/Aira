import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  MessageFlags,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  StringSelectMenuBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

import { icons } from '@/utils/icons';

export const CREATE_INVITE_IDS = {
  select: 'createinvite_select',
  page: 'createinvite_page',
} as const;

export const CREATE_INVITE_PAGE_SIZE = 25;

export function createInviteReplyFlags(ephemeral = true) {
  return ephemeral
    ? MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
    : MessageFlags.IsComponentsV2;
}

function escapeMd(text: string) {
  return text.replace(/([*_`~|\\])/g, '\\$1');
}

export function listBotGuilds(client: any) {
  return [...(client.guilds?.cache?.values?.() ?? [])].sort((a: any, b: any) =>
    String(a.name).localeCompare(String(b.name), undefined, { sensitivity: 'base' }),
  );
}

export function buildCreateInviteDeniedUI() {
  return new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      [
        `**- ${icons.cross} Developer Only**`,
        ``,
        `> Only bot developers can use this command.`,
      ].join('\n'),
    ),
  );
}

export function buildCreateInviteUI(
  client: any,
  options?: {
    page?: number;
    result?: {
      guildName: string;
      guildId: string;
      url?: string;
      channelName?: string;
      error?: string;
    };
  },
) {
  const guilds = listBotGuilds(client);
  const pageSize = CREATE_INVITE_PAGE_SIZE;
  const totalPages = Math.max(1, Math.ceil(guilds.length / pageSize));
  const page = Math.min(Math.max(0, options?.page ?? 0), totalPages - 1);
  const slice = guilds.slice(page * pageSize, page * pageSize + pageSize);

  const container = new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `## ${icons.server} Create Server Invite`,
              ``,
              `> Developer only — pick a server to generate a permanent invite.`,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(
          new ThumbnailBuilder().setURL(client.user.displayAvatarURL({ size: 1024 })),
        ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small).setDivider(true),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `**Servers**`,
          `> **Total:** \`${guilds.length}\``,
          totalPages > 1 ? `> **Page:** \`${page + 1}/${totalPages}\`` : null,
        ]
          .filter(Boolean)
          .join('\n'),
      ),
    );

  if (options?.result) {
    const r = options.result;
    container
      .addSeparatorComponents(
        new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small).setDivider(true),
      )
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          r.error
            ? [
                `**${icons.cross} Failed**`,
                `> **Server:** ${escapeMd(r.guildName)} (\`${r.guildId}\`)`,
                `> ${escapeMd(r.error)}`,
              ].join('\n')
            : [
                `**${icons.tick} Invite ready**`,
                `> **Server:** ${escapeMd(r.guildName)} (\`${r.guildId}\`)`,
                r.channelName ? `> **Channel:** #${escapeMd(r.channelName)}` : null,
                r.url ? `> **Link:** ${r.url}` : null,
              ]
                .filter(Boolean)
                .join('\n'),
        ),
      );

    if (r.url) {
      container.addActionRowComponents(
        new ActionRowBuilder<ButtonBuilder>().addComponents(
          new ButtonBuilder()
            .setStyle(ButtonStyle.Link)
            .setLabel('Open invite')
            .setURL(r.url),
        ),
      );
    }
  }

  if (!guilds.length) {
    container
      .addSeparatorComponents(
        new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small).setDivider(true),
      )
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          `> ${icons.nothing} This bot is not in any servers.`,
        ),
      );
    return container;
  }

  container
    .addSeparatorComponents(
      new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small).setDivider(true),
    )
    .addActionRowComponents(
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId(`${CREATE_INVITE_IDS.select}:${page}`)
          .setPlaceholder('Select a server…')
          .addOptions(
            slice.map((g: any) => ({
              label: String(g.name).slice(0, 100),
              description: `${g.memberCount ?? '?'} members · ${g.id}`.slice(0, 100),
              value: g.id,
            })),
          ),
      ),
    );

  if (totalPages > 1) {
    container.addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId(`${CREATE_INVITE_IDS.page}:${page - 1}`)
          .setLabel('Previous')
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(page <= 0),
        new ButtonBuilder()
          .setCustomId(`${CREATE_INVITE_IDS.page}:${page + 1}`)
          .setLabel('Next')
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(page >= totalPages - 1),
      ),
    );
  }

  return container;
}
