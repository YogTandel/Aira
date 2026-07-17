import { icons } from '@/utils/icons';
import { MessageFlags } from 'discord.js';
import { buildErrorReply } from '@/commands/automod/ui/ErrorUI';
import { sendErrorLog, sendSuccessLog } from '@/utils/webhookLogger';
import { buildcustomizeContainer } from '@/commands/customize/ui/buildUI';
import { parsePrefixCustomizeInput, parseSlashCustomizeInput } from '@/commands/customize/utils/parseProfileInput';
import { saveGuildProfile } from '@/commands/customize/utils/saveGuildProfile';

export async function execute(interaction: any) {
  await interaction.deferReply({ flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral });

  const guildId = interaction.guildId!;
  const client = interaction.client;

  try {
    const patch = parseSlashCustomizeInput(interaction);

    const hasAnyField =
      patch.botName !== undefined ||
      patch.avatarUrl !== undefined ||
      patch.bannerUrl !== undefined;

    if (!hasAnyField) {
      return interaction.editReply(
        buildErrorReply(
          'Nothing to set',
          'Provide a name, avatar (upload or URL), or banner (upload or URL).',
        ),
      );
    }

    const finalData = await saveGuildProfile(client, guildId, patch);

    await sendSuccessLog({
      command: 'customize set',
      user: interaction.user,
      guild: interaction.guild,
      channel: interaction.channel,
      client,
    });

    return interaction.editReply({
      components: [buildcustomizeContainer(client, finalData, `${icons.tick} Profile Set`)],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  } catch (err) {
    await sendErrorLog(err, 'Customize Set');
    return interaction.editReply(
      buildErrorReply('Operation Failed', 'An error occurred while updating the bot profile'),
    );
  }
}

export async function executePrefix(message: any, args: string[]) {
  const client = message.client;
  const guildId = message.guildId;

  if (!guildId) return;

  try {
    const patch = parsePrefixCustomizeInput(args);

    if (
      patch.botName === undefined &&
      patch.avatarUrl === undefined &&
      patch.bannerUrl === undefined
    ) {
      return message.reply(
        buildErrorReply(
          'Nothing to set',
          'Usage: `customize set <name> <avatar url> <banner url>`',
        ),
      );
    }

    const finalData = await saveGuildProfile(client, guildId, patch);

    await sendSuccessLog({
      command: 'customize set',
      user: message.author,
      guild: message.guild,
      channel: message.channel,
      client,
    });

    return message.reply({
      components: [buildcustomizeContainer(client, finalData, `${icons.tick} Profile Set`)],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch (err) {
    await sendErrorLog(err, 'Customize Set Prefix');
    return message.reply(
      buildErrorReply('Operation Failed', 'An error occurred while updating the bot profile'),
    );
  }
}
