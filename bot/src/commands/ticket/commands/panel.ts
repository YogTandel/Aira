import {
  ActionRowBuilder,
  MessageFlags,
  StringSelectMenuBuilder,
  ContainerBuilder,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

import { resendTicketPanel } from '@/commands/ticket/utils/resendPanel';
import { listGuildPanels } from '@/ticket/db/ticketDb';
import { canManageTicketAdmin } from '@/ticket/access';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

function buildPickPanelUI(panels: Awaited<ReturnType<typeof listGuildPanels>>, avatar: string, userId: string) {
  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `## ${icons.ticket} Resend Ticket Panel`,
              ``,
              `> Pick which panel to resend.`,
              `> The old message is deleted and a new **embed + dropdown/buttons** panel is posted.`,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)),
    )
    .addActionRowComponents(
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId(`ticket:resend_panel_select:${userId}`)
          .setPlaceholder('Select a panel to resend…')
          .addOptions(
            panels.map((p, i) => ({
              label: (p.name?.trim() || p.title?.trim() || `Panel ${i + 1}`).slice(0, 100),
              value: p.id,
              description: `${p.panelType === 'button' ? 'Buttons' : 'Dropdown'} · ${
                p.openMode === 'thread' ? 'Threads' : 'Channels'
              }${p.messageId ? ' · posted' : ' · not posted'}`.slice(0, 100),
            })),
          ),
      ),
    );
}

export async function execute(interaction: any) {
  if (!interaction.guild) {
    return interaction.reply(
      buildSimpleReply(`${icons.cross} This command only works in a server.`, true),
    );
  }

  if (!canManageTicketAdmin(interaction.member)) {
    return interaction.reply(
      buildSimpleReply(`${icons.cross} You need staff permissions to resend panels.`, true),
    );
  }

  const panels = await listGuildPanels(interaction.guild.id);
  if (!panels.length) {
    return interaction.reply(
      buildSimpleReply(
        `${icons.cross} No panels configured. Use \`/ticket setup\` first, then \`/ticket panel\` to send.`,
        true,
      ),
    );
  }

  // Single panel → resend immediately
  if (panels.length === 1) {
    await interaction.deferReply({ flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral });
    try {
      const result = await resendTicketPanel({
        guild: interaction.guild,
        panelId: panels[0].id,
        footerText: `${interaction.guild.name} Tickets`,
      });
      return interaction.editReply(
        buildSimpleReply(
          `${icons.tick} Panel resent in <#${result.channel.id}>.`,
          true,
        ),
      );
    } catch (err: any) {
      return interaction.editReply(
        buildSimpleReply(`${icons.cross} ${err?.message ?? 'Failed to resend panel.'}`, true),
      );
    }
  }

  const avatar =
    interaction.guild.iconURL({ size: 256 }) ||
    interaction.client.user.displayAvatarURL({ size: 256 });

  return interaction.reply({
    components: [buildPickPanelUI(panels, avatar, interaction.user.id)],
    flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
  });
}

export async function handleResendPanelSelect(interaction: any): Promise<boolean> {
  if (!interaction.customId?.startsWith('ticket:resend_panel_select:')) return false;

  const userId = interaction.customId.slice('ticket:resend_panel_select:'.length);
  if (interaction.user.id !== userId) {
    await interaction.reply(
      buildSimpleReply(`${icons.cross} Only the user who ran the command can select a panel.`, true),
    );
    return true;
  }

  if (!canManageTicketAdmin(interaction.member)) {
    await interaction.reply(
      buildSimpleReply(`${icons.cross} You need staff permissions to resend panels.`, true),
    );
    return true;
  }

  const panelId = interaction.values[0];
  await interaction.deferUpdate();

  try {
    const result = await resendTicketPanel({
      guild: interaction.guild,
      panelId,
      footerText: `${interaction.guild.name} Tickets`,
    });
    await interaction.editReply(
      buildSimpleReply(`${icons.tick} Panel resent in <#${result.channel.id}>.`, true),
    );
  } catch (err: any) {
    await interaction.editReply(
      buildSimpleReply(`${icons.cross} ${err?.message ?? 'Failed to resend panel.'}`, true),
    );
  }

  return true;
}
