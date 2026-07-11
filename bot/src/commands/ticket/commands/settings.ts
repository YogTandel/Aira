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

import { listGuildPanels } from '@/ticket/db/ticketDb';
import { canManageTickets } from '@/ticket/permissions';
import { MAX_TICKET_PANELS } from '@/ticket/types';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { getBotAvatar } from '@/utils/getBotProfile';
import { icons } from '@/utils/icons';

type PanelRow = Awaited<ReturnType<typeof listGuildPanels>>[number];

function panelDisplayName(panel: PanelRow, index = 0) {
  return panel.name?.trim() || panel.title?.trim() || `Panel ${index + 1}`;
}

export function buildSettingsUI(panels: PanelRow[], avatar: string) {
  const lines =
    panels.length > 0
      ? panels
          .map((p, i) => {
            const name = panelDisplayName(p, i);
            const type = p.panelType === 'button' ? 'Button' : 'Select';
            const mode = p.openMode === 'thread' ? 'Threads' : 'Channels';
            return `**${i + 1}.** \`${name}\` — ${type} · **${mode}** — <#${p.channelId}>`;
          })
          .join('\n')
      : `> No panels configured yet. Use \`/ticket setup\`.`;

  const container = new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent('- **Ticket Panel Settings**'),
          new TextDisplayBuilder().setContent(`> Panels: **${panels.length}/${MAX_TICKET_PANELS}**`),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent('- **Configured Panels**'),
      new TextDisplayBuilder().setContent(lines),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    );

  if (panels.length > 0) {
    container
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          `> Select a panel below to switch **Threads** ↔ **Channels**.`,
        ),
      )
      .addActionRowComponents(
        new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
          new StringSelectMenuBuilder()
            .setCustomId('ticket:settings_pick_panel')
            .setPlaceholder('Select a panel to manage…')
            .addOptions(
              panels.map((p, i) => {
                const name = panelDisplayName(p, i);
                const mode = p.openMode === 'thread' ? 'Threads' : 'Channels';
                return {
                  label: name.slice(0, 100),
                  value: p.id,
                  description: `${p.panelType === 'button' ? 'Button' : 'Select'} · ${mode}`.slice(
                    0,
                    100,
                  ),
                };
              }),
            ),
        ),
      )
      .addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
      );
  }

  container.addActionRowComponents(
    new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId('ticket:goto_setup')
        .setLabel('Setup New Panel')
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(panels.length >= MAX_TICKET_PANELS),
    ),
  );

  return container;
}

export function buildPanelOpenModeSettingsUI(panel: PanelRow, avatar: string) {
  const name = panelDisplayName(panel);
  const isThread = panel.openMode === 'thread';
  const modeLabel = isThread ? 'Threads' : 'Channels';
  const type = panel.panelType === 'button' ? 'Button' : 'Select';
  const systemPreview = (panel.systemMessage?.trim() || 'Using default system message').slice(
    0,
    180,
  );

  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`- **Panel:** \`${name}\``),
          new TextDisplayBuilder().setContent(
            [
              `> **Type:** ${type}`,
              `> **Channel:** <#${panel.channelId}>`,
              `> **Open mode:** **${modeLabel}**`,
              ``,
              isThread
                ? `> New tickets open as **threads** under the panel channel.`
                : `> New tickets open as **separate channels**${
                    panel.ticketCategoryId
                      ? ` in <#${panel.ticketCategoryId}>`
                      : ' (uses panel channel category if set)'
                  }.`,
              ``,
              `> **System message** (ticket open body):`,
              `> ${systemPreview}${
                (panel.systemMessage?.trim().length ?? 0) > 180 ? '…' : ''
              }`,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `> Switch how tickets open for this panel. Existing tickets are not changed.`,
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId(`ticket:set_open_mode:${panel.id}:thread`)
          .setLabel('Open as Threads')
          .setStyle(isThread ? ButtonStyle.Success : ButtonStyle.Secondary)
          .setDisabled(isThread),
        new ButtonBuilder()
          .setCustomId(`ticket:set_open_mode:${panel.id}:channel`)
          .setLabel('Open as Channels')
          .setStyle(!isThread ? ButtonStyle.Success : ButtonStyle.Secondary)
          .setDisabled(!isThread),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `> **System Message** is the embed text users see when a ticket opens. Edit it anytime.`,
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId(`ticket:edit_panel_system:${panel.id}`)
          .setLabel('Edit System Message')
          .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
          .setCustomId('ticket:settings_back')
          .setLabel('Back to Settings')
          .setStyle(ButtonStyle.Secondary),
      ),
    );
}

export async function execute(interaction: any) {
  if (!interaction.guild || !interaction.member) {
    return interaction.reply(
      buildSimpleReply(`${icons.cross} This only works in a server.`, true),
    );
  }

  if (!canManageTickets(interaction.member)) {
    return interaction.reply(
      buildSimpleReply(`${icons.cross} You need **Manage Server** to manage tickets.`, true),
    );
  }

  const panels = await listGuildPanels(interaction.guild.id);
  const avatar = getBotAvatar(interaction.client, undefined, interaction.guild);

  return interaction.reply({
    components: [buildSettingsUI(panels, avatar)],
    flags: MessageFlags.IsComponentsV2,
  });
}
