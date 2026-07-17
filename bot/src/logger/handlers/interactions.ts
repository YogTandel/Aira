import {
  ActionRowBuilder,
  ChannelSelectMenuBuilder,
  MessageFlags,
  StringSelectMenuBuilder,
} from 'discord.js';

import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { autoGenerateLoggerChannels } from '@/logger/dispatch';
import { setLoggerSettings } from '@/logger/db/loggerDb';
import { botCanManageLoggerSetup, canManageLogger } from '@/logger/permissions';
import type { LoggerChannelKey } from '@/logger/types';
import { LOGGER_CHANNEL_META } from '@/logger/types';
import { LOGGER_TEXT_CHANNEL_TYPES } from '@/logger/ui/buildSetupUI';
import {
  clearLoggerPanelSession,
  refreshLoggerPanelMessage,
  touchLoggerPanelSession,
} from '@/logger/session';

async function guard(interaction: any): Promise<boolean> {
  if (!interaction.guild) {
    await interaction.reply(buildSimpleReply(`${icons.cross} This only works in a server.`, true));
    return false;
  }

  const member = interaction.member;
  if (!member || !canManageLogger(interaction.guild, member)) {
    await interaction.reply(
      buildSimpleReply(
        `${icons.cross} You need **Administrator** or **Manage Server**, and a role above the bot.`,
        true,
      ),
    );
    return false;
  }

  return true;
}

async function refreshPanel(interaction: any, panelMessageId?: string) {
  const panelId = panelMessageId ?? interaction.message?.id;
  if (!panelId || !interaction.guild || !interaction.channel) return;

  const ok = await refreshLoggerPanelMessage(
    interaction.client,
    interaction.guild,
    interaction.channel.id,
    panelId,
    interaction.user.displayAvatarURL({ size: 1024 }),
  );

  if (ok) await touchLoggerPanelSession(panelId);
}

function logTypeSelect(customId: string, placeholder: string) {
  return new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId(customId)
      .setPlaceholder(placeholder)
      .addOptions(
        LOGGER_CHANNEL_META.map((meta) => ({
          label: meta.label,
          value: meta.key,
          description: `Configure ${meta.label.toLowerCase()}`,
        })),
      ),
  );
}

export async function handleLoggerButton(interaction: any): Promise<boolean> {
  const id = interaction.customId;
  if (!id.startsWith('logger:')) return false;

  if (!(await guard(interaction))) return true;

  const action = id.slice('logger:'.length);

  if (action === 'exit') {
    await interaction.deferUpdate();
    clearLoggerPanelSession(interaction.message.id);
    try {
      await interaction.message.delete();
    } catch {
      // ignore
    }
    return true;
  }

  if (action === 'enable') {
    await setLoggerSettings(interaction.guild.id, { enabled: true });
    await interaction.deferUpdate();
    await refreshPanel(interaction);
    return true;
  }

  if (action === 'disable') {
    await setLoggerSettings(interaction.guild.id, { enabled: false });
    await interaction.deferUpdate();
    await refreshPanel(interaction);
    return true;
  }

  if (action === 'auto_generate') {
    const botCheck = botCanManageLoggerSetup(interaction.guild);
    if (!botCheck.ok) {
      await interaction.reply(buildSimpleReply(`${icons.cross} ${botCheck.reason}`, true));
      return true;
    }

    await interaction.deferUpdate();

    try {
      await autoGenerateLoggerChannels(interaction.guild);
      await refreshPanel(interaction);
      await interaction.followUp(
        buildSimpleReply(
          `${icons.tick} Created **Aira Log Setup** category with log channels and enabled the logger.`,
          true,
        ),
      );
    } catch (err) {
      await interaction.followUp(
        buildSimpleReply(
          `${icons.cross} ${err instanceof Error ? err.message : 'Failed to auto-generate channels.'}`,
          true,
        ),
      );
    }

    return true;
  }

  if (action === 'setup_channel') {
    await interaction.deferUpdate();
    await refreshPanel(interaction);
    await interaction.followUp({
      components: [
        logTypeSelect(`logger:pick_setup:${interaction.message.id}`, 'Select a log type to configure'),
      ],
      flags: MessageFlags.Ephemeral,
    });
    return true;
  }

  if (action === 'remove_channel') {
    await interaction.deferUpdate();
    await refreshPanel(interaction);
    await interaction.followUp({
      components: [
        logTypeSelect(`logger:pick_remove:${interaction.message.id}`, 'Select a log type to clear'),
      ],
      flags: MessageFlags.Ephemeral,
    });
    return true;
  }

  return true;
}

export async function handleLoggerStringSelect(interaction: any): Promise<boolean> {
  const id = interaction.customId;
  if (!id.startsWith('logger:pick_setup:') && !id.startsWith('logger:pick_remove:')) return false;

  if (!(await guard(interaction))) return true;

  const isRemove = id.startsWith('logger:pick_remove:');
  const panelMessageId = id.split(':').pop()!;
  const key = interaction.values[0] as LoggerChannelKey;
  const meta = LOGGER_CHANNEL_META.find((m) => m.key === key);
  if (!meta) {
    await interaction.reply(buildSimpleReply(`${icons.cross} Invalid log type.`, true));
    return true;
  }

  if (isRemove) {
    await setLoggerSettings(interaction.guild.id, { [key]: null });
    await interaction.update(
      buildSimpleReply(`${icons.tick} Cleared **${meta.label}**.`, true),
    );
    await refreshPanel(interaction, panelMessageId);
    return true;
  }

  await interaction.update({
    components: [
      new ActionRowBuilder<ChannelSelectMenuBuilder>().addComponents(
        new ChannelSelectMenuBuilder()
          .setCustomId(`logger:set_channel:${key}:${panelMessageId}`)
          .setPlaceholder(`Select channel for ${meta.label}`)
          .setChannelTypes(LOGGER_TEXT_CHANNEL_TYPES)
          .setMinValues(1)
          .setMaxValues(1),
      ),
    ],
    flags: MessageFlags.Ephemeral,
  });

  return true;
}

export async function handleLoggerChannelSelect(interaction: any): Promise<boolean> {
  if (!interaction.isChannelSelectMenu()) return false;

  const id = interaction.customId;
  if (!id.startsWith('logger:set_channel:')) return false;

  if (!(await guard(interaction))) return true;

  const [, , key, panelMessageId] = id.split(':');
  const meta = LOGGER_CHANNEL_META.find((m) => m.key === (key as LoggerChannelKey));
  const channelId = interaction.values[0];

  if (!meta || !channelId) {
    await interaction.reply(buildSimpleReply(`${icons.cross} Invalid selection.`, true));
    return true;
  }

  await setLoggerSettings(interaction.guild.id, { [key]: channelId, enabled: true });
  await interaction.update(
    buildSimpleReply(`${icons.tick} **${meta.label}** set to <#${channelId}>.`, true),
  );
  await refreshPanel(interaction, panelMessageId);

  return true;
}
