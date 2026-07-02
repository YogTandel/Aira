import { PermissionFlagsBits, SlashCommandBuilder, MessageFlags } from 'discord.js';

import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { getLoggerSettings } from '@/logger/db/loggerDb';
import { botCanManageLoggerSetup, canManageLogger } from '@/logger/permissions';
import { buildLoggerSetupUI } from '@/logger/ui/buildSetupUI';
import { registerLoggerPanelSession } from '@/logger/session';

export const data = new SlashCommandBuilder()
  .setName('logsetup')
  .setDescription('Configure server logging channels and enable the logger system')
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator);

export async function execute(interaction: any) {
  if (!interaction.guild) {
    return interaction.reply(buildSimpleReply(`${icons.cross} This command only works in a server.`, true));
  }

  const member = interaction.member;
  if (!member || !canManageLogger(interaction.guild, member)) {
    return interaction.reply(
      buildSimpleReply(
        `${icons.cross} You need **Administrator** or **Manage Server**, and a role above the bot.`,
        true,
      ),
    );
  }

  const botCheck = botCanManageLoggerSetup(interaction.guild);
  if (!botCheck.ok) {
    return interaction.reply(buildSimpleReply(`${icons.cross} ${botCheck.reason}`, true));
  }

  const settings = await getLoggerSettings(interaction.guild.id);
  const avatar = interaction.user.displayAvatarURL({ size: 1024 });
  const payload = buildLoggerSetupUI(interaction.client, interaction.guild, settings, avatar);

  await interaction.reply(payload);
  const panel = await interaction.fetchReply().catch(() => null);
  if (panel && 'id' in panel) {
    registerLoggerPanelSession(panel.id, interaction.client, interaction.guild, panel.channelId, avatar);
  }
}

export async function executePrefix(message: any) {
  if (!message.guild) {
    return message.reply(buildSimpleReply(`${icons.cross} This command only works in a server.`, false));
  }

  const member = message.member;
  if (!member || !canManageLogger(message.guild, member)) {
    return message.reply(
      buildSimpleReply(
        `${icons.cross} You need **Administrator** or **Manage Server**, and a role above the bot.`,
        false,
      ),
    );
  }

  const botCheck = botCanManageLoggerSetup(message.guild);
  if (!botCheck.ok) {
    return message.reply(buildSimpleReply(`${icons.cross} ${botCheck.reason}`, false));
  }

  const settings = await getLoggerSettings(message.guild.id);
  const avatar = message.author.displayAvatarURL({ size: 1024 });
  const payload = buildLoggerSetupUI(message.client, message.guild, settings, avatar);

  const panel = await message.reply(payload);
  registerLoggerPanelSession(panel.id, message.client, message.guild, panel.channelId, avatar);
}
