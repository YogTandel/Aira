import { db } from '@/db';
import { eq } from 'drizzle-orm';
import { icons } from '@/utils/icons';
import { botProfiles } from '@/db/schema';
import { MessageFlags } from 'discord.js';
import { buildcustomizeContainer } from '@/commands/customize/ui/buildUI';
import { enqueueProfileUpdate } from '@/utils/profileQueue';

export async function execute(interaction: any) {
  await interaction.deferReply({ flags: MessageFlags.IsComponentsV2 });

  const guildId = interaction.guildId!;
  const client = interaction.client;

  const [profile] = await db
    .select()
    .from(botProfiles)
    .where(eq(botProfiles.guildId, guildId))
    .limit(1);

  if (!profile) {
    return interaction.editReply(`${icons.cross} No profile found`);
  }

  enqueueProfileUpdate({
    client,
    guildId,
    name: profile.botName,
    avatarUrl: profile.avatarUrl,
    bannerUrl: profile.bannerUrl,
  });

  return interaction.editReply({
    components: [buildcustomizeContainer(client, profile, `${icons.tick} Profile Refreshed`)],
    flags: MessageFlags.IsComponentsV2,
  });
}

export async function executePrefix(message: any) {
  const client = message.client;
  const guildId = message.guildId;

  if (!guildId) return;

  const [profile] = await db
    .select()
    .from(botProfiles)
    .where(eq(botProfiles.guildId, guildId))
    .limit(1);

  if (!profile) {
    return message.reply(`${icons.cross} No profile found`);
  }

  enqueueProfileUpdate({
    client,
    guildId,
    name: profile.botName,
    avatarUrl: profile.avatarUrl,
    bannerUrl: profile.bannerUrl,
  });

  return message.reply({
    components: [buildcustomizeContainer(client, profile, `${icons.tick} Profile Refreshed`)],
    flags: MessageFlags.IsComponentsV2,
  });
}
