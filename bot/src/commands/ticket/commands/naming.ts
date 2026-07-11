import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  LabelBuilder,
  MessageFlags,
  ModalBuilder,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  TextInputBuilder,
  TextInputStyle,
  ThumbnailBuilder,
} from 'discord.js';

import { getGuildSettings, setNamingFormat } from '@/ticket/db/ticketDb';
import { canManageTickets } from '@/ticket/permissions';
import { DEFAULT_NAMING_FORMAT } from '@/ticket/types';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { getBotAvatar } from '@/utils/getBotProfile';
import { icons } from '@/utils/icons';

export function buildNamingUI(format: string, avatar: string) {
  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent('- **Ticket Channel Naming**'),
          new TextDisplayBuilder().setContent(`> Current format: \`${format}\``),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `**Placeholders:**`,
          `> \`{number}\` — ticket number`,
          `> \`{username}\` — opener username`,
          `> \`{category}\` — ticket category`,
          `> \`{userid}\` — opener user ID`,
        ].join('\n'),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId('ticket:edit_naming')
          .setLabel('Edit Format')
          .setStyle(ButtonStyle.Secondary),
      ),
    );
}

export function buildNamingModal(current: string) {
  return new ModalBuilder()
    .setCustomId('ticket:modal_naming')
    .setTitle('Ticket Channel Naming')
    .addLabelComponents(
      new LabelBuilder()
        .setLabel('Naming format')
        .setDescription('Placeholders: {number}, {username}, {category}, {userid}')
        .setTextInputComponent(
          new TextInputBuilder()
            .setCustomId('naming_format')
            .setStyle(TextInputStyle.Short)
            .setRequired(true)
            .setMaxLength(100)
            .setPlaceholder(DEFAULT_NAMING_FORMAT)
            .setValue(current),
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
      buildSimpleReply(`${icons.cross} You need **Manage Server** to configure naming.`, true),
    );
  }

  const settings = await getGuildSettings(interaction.guild.id);
  const avatar = getBotAvatar(interaction.client, undefined, interaction.guild);

  return interaction.reply({
    components: [buildNamingUI(settings.namingFormat, avatar)],
    flags: MessageFlags.IsComponentsV2,
  });
}

export async function handleNamingModal(interaction: any) {
  if (interaction.customId !== 'ticket:modal_naming') return false;
  if (!interaction.guild || !interaction.member || !canManageTickets(interaction.member)) {
    await interaction.reply(
      buildSimpleReply(`${icons.cross} You cannot configure naming.`, true),
    );
    return true;
  }

  const format = interaction.fields.getTextInputValue('naming_format').trim();
  if (!format) {
    await interaction.reply(
      buildSimpleReply(`${icons.cross} Naming format cannot be empty.`, true),
    );
    return true;
  }

  await setNamingFormat(interaction.guild.id, format);
  const avatar = getBotAvatar(interaction.client, undefined, interaction.guild);

  await interaction.reply({
    components: [buildNamingUI(format, avatar)],
    flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
  });

  return true;
}
