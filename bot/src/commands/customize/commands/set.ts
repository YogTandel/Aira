import { db } from '@/db';
import { icons } from '@/utils/icons';
import { MessageFlags } from 'discord.js';
import { botProfiles } from '@/db/schema';
import { enqueueProfileUpdate } from '@/utils/profileQueue';
import { buildErrorReply } from '@/commands/automod/ui/ErrorUI';
import { sendErrorLog, sendSuccessLog } from '@/utils/webhookLogger';
import { buildcustomizeContainer } from '@/commands/customize/ui/buildUI';
import { applyGuildProfile } from '@/commands/customize/utils/applyGuildProfile';

export async function execute(interaction: any) {
  await interaction.deferReply();

  const guildId = interaction.guildId!;
  const client = interaction.client;

  try {
    const name = interaction.options.getString('name');
    const avatarUrl = interaction.options.getString('avatar_url');
    const bannerUrl = interaction.options.getString('banner_url');

    const finalData = {
      botName: name,
      avatarUrl,
      bannerUrl,
    };

    await db
      .insert(botProfiles)
      .values({ guildId, ...finalData })
      .onConflictDoUpdate({
        target: botProfiles.guildId,
        set: { ...finalData, updatedAt: new Date().toISOString() },
      });

    enqueueProfileUpdate({
      client,
      guildId,
      name,
      avatarUrl,
      bannerUrl,
    });

    await applyGuildProfile({
      client,
      guildId,
      name,
      avatarUrl,
      bannerUrl,
    });

    await sendSuccessLog({
      command: 'customize set',
      user: interaction.user,
      guild: interaction.guild,
      channel: interaction.channel,
      client,
    });

    return interaction.editReply({
      components: [buildcustomizeContainer(client, finalData, `${icons.tick} Profile Set`)],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch (err) {
    await sendErrorLog(err, 'Customize Set');
    return interaction.editReply(
      buildErrorReply('Operation Failed', 'An error occurred while updating the bot profile'),
    );
  }
}

/**
 * PREFIX
 */
export async function executePrefix(message: any, args: string[]) {
  const client = message.client;
  const guildId = message.guildId;

  if (!guildId) return;

  try {
    const name = args[0] || null;
    const avatarUrl = args[1] || null;
    const bannerUrl = args[2] || null;

    const finalData = { botName: name, avatarUrl, bannerUrl };

    await db
      .insert(botProfiles)
      .values({ guildId, ...finalData })
      .onConflictDoUpdate({
        target: botProfiles.guildId,
        set: { ...finalData, updatedAt: new Date().toISOString() },
      });

    enqueueProfileUpdate({ client, guildId, name, avatarUrl, bannerUrl });

    await applyGuildProfile({ client, guildId, name, avatarUrl, bannerUrl });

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
