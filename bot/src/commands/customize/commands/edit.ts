import { db } from '@/db';
import { eq } from 'drizzle-orm';
import { icons } from '@/utils/icons';
import { MessageFlags } from 'discord.js';
import { botProfiles } from '@/db/schema';
import { enqueueProfileUpdate } from '@/utils/profileQueue';
import { buildcustomizeContainer } from '@/commands/customize/ui/buildUI';
import { sendErrorLog, sendSuccessLog } from '@/utils/webhookLogger';
import { applyGuildProfile } from '@/commands/customize/utils/applyGuildProfile';
import { buildSimpleReply } from '@/ui/SimpleUI';

export async function execute(interaction: any) {
  await interaction.deferReply();

  const guildId = interaction.guildId!;
  const client = interaction.client;

  try {
    const name = interaction.options.getString('name');
    const avatarUrl = interaction.options.getString('avatar_url');
    const bannerUrl = interaction.options.getString('banner_url');

    const [existing] = await db
      .select()
      .from(botProfiles)
      .where(eq(botProfiles.guildId, guildId))
      .limit(1);

    const finalData = {
      botName: name ?? existing?.botName ?? null,
      avatarUrl: avatarUrl ?? existing?.avatarUrl ?? null,
      bannerUrl: bannerUrl ?? existing?.bannerUrl ?? null,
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
      name: finalData.botName,
      avatarUrl: finalData.avatarUrl,
      bannerUrl: finalData.bannerUrl,
    });

    await applyGuildProfile({
      client,
      guildId,
      name: finalData.botName,
      avatarUrl: finalData.avatarUrl,
      bannerUrl: finalData.bannerUrl,
    });

    await sendSuccessLog({
      command: 'customize edit',
      user: interaction.user,
      guild: interaction.guild,
      channel: interaction.channel,
      client,
    });

    return interaction.editReply({
      components: [buildcustomizeContainer(client, finalData, `${icons.tick} Profile Updated`)],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch (err) {
    await sendErrorLog(err, 'Customize Edit');
    return interaction.editReply(buildSimpleReply(`${icons.cross} Failed`));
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

    const [existing] = await db
      .select()
      .from(botProfiles)
      .where(eq(botProfiles.guildId, guildId))
      .limit(1);

    const finalData = {
      botName: name ?? existing?.botName ?? null,
      avatarUrl: avatarUrl ?? existing?.avatarUrl ?? null,
      bannerUrl: bannerUrl ?? existing?.bannerUrl ?? null,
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
      name: finalData.botName,
      avatarUrl: finalData.avatarUrl,
      bannerUrl: finalData.bannerUrl,
    });

    await applyGuildProfile({
      client,
      guildId,
      name: finalData.botName,
      avatarUrl: finalData.avatarUrl,
      bannerUrl: finalData.bannerUrl,
    });

    return message.reply({
      components: [buildcustomizeContainer(client, finalData, `${icons.tick} Profile Updated`)],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch (err) {
    await sendErrorLog(err, 'Customize Edit Prefix');
    return message.reply(`${icons.cross} Failed`);
  }
}
