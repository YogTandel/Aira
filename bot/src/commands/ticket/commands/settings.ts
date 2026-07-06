import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  MessageFlags,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

import { listGuildPanels } from '@/ticket/db/ticketDb';
import { canManageTickets } from '@/ticket/permissions';
import { MAX_TICKET_PANELS } from '@/ticket/types';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { getBotAvatar } from '@/utils/getBotProfile';
import { icons } from '@/utils/icons';

export function buildSettingsUI(panels: Awaited<ReturnType<typeof listGuildPanels>>, avatar: string) {
  const lines =
    panels.length > 0
      ? panels
          .map(
            (p, i) =>
              `**${i + 1}.** ${p.panelType === 'button' ? 'Button' : 'Select'} panel — <#${p.channelId}>`,
          )
          .join('\n')
      : `> No panels configured yet. Use \`/ticket setup\`.`;

  return new ContainerBuilder()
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
    )
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId('ticket:goto_setup')
          .setLabel('Setup New Panel')
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(panels.length >= MAX_TICKET_PANELS),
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
