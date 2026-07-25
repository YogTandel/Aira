import { db } from '@/db';
import { eq } from 'drizzle-orm';
import { icons } from '@/utils/icons';
import { botProfiles } from '@/db/schema';
import { MessageFlags } from 'discord.js';
import { buildcustomizeContainer } from '@/commands/customize/ui/buildUI';
import { resetGuildProfile } from '@/commands/customize/utils/resetGuildProfile';
import { refreshPanelForProfile } from '@/music/panel';

export async function execute(interaction: any) {
  await interaction.deferReply({ flags: MessageFlags.IsComponentsV2 });

  const guildId = interaction.guildId!;
  const client = interaction.client;

  await db.delete(botProfiles).where(eq(botProfiles.guildId, guildId));
  await resetGuildProfile(client, guildId);
  await refreshPanelForProfile(client, guildId).catch(() => null);

  return interaction.editReply({
    components: [buildcustomizeContainer(client, {}, `${icons.tick} Profile Removed`)],
    flags: MessageFlags.IsComponentsV2,
  });
}

export async function executePrefix(message: any) {
  const client = message.client;
  const guildId = message.guildId;

  if (!guildId) return;

  await db.delete(botProfiles).where(eq(botProfiles.guildId, guildId));
  await resetGuildProfile(client, guildId);
  await refreshPanelForProfile(client, guildId).catch(() => null);

  return message.reply({
    components: [buildcustomizeContainer(client, {}, `${icons.tick} Profile Removed`)],
    flags: MessageFlags.IsComponentsV2,
  });
}
