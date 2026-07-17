import { icons } from '@/utils/icons';
import { MessageFlags } from 'discord.js';
import { buildcustomizeContainer } from '@/commands/customize/ui/buildUI';
import { sendErrorLog, sendSuccessLog } from '@/utils/webhookLogger';
import {
  parsePrefixCustomizeInput,
  parseSlashCustomizeInput,
} from '@/commands/customize/utils/parseProfileInput';
import { saveGuildProfile } from '@/commands/customize/utils/saveGuildProfile';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { buildErrorReply } from '@/commands/automod/ui/ErrorUI';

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
          'Nothing to edit',
          'Provide a name, avatar (upload or URL), or banner (upload or URL).',
        ),
      );
    }

    const finalData = await saveGuildProfile(client, guildId, patch);

    await sendSuccessLog({
      command: 'customize edit',
      user: interaction.user,
      guild: interaction.guild,
      channel: interaction.channel,
      client,
    });

    return interaction.editReply({
      components: [buildcustomizeContainer(client, finalData, `${icons.tick} Profile Updated`)],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  } catch (err) {
    await sendErrorLog(err, 'Customize Edit');
    return interaction.editReply(buildSimpleReply(`${icons.cross} Failed`, true));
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
          'Nothing to edit',
          'Usage: `customize edit <name> <avatar url> <banner url>`',
        ),
      );
    }

    const finalData = await saveGuildProfile(client, guildId, patch);

    return message.reply({
      components: [buildcustomizeContainer(client, finalData, `${icons.tick} Profile Updated`)],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch (err) {
    await sendErrorLog(err, 'Customize Edit Prefix');
    return message.reply(`${icons.cross} Failed`);
  }
}
