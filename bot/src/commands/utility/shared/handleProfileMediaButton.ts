import { buildProfileMediaUI } from '@/commands/utility/shared/buildProfileMediaUI';
import { fetchProfileContext, parseProfileMediaId } from '@/commands/utility/shared/profileMedia';

export async function handleProfileMediaButton(interaction: any) {
  const parsed = parseProfileMediaId(interaction.customId);
  if (!parsed) return false;

  const guild =
    parsed.guildId && interaction.client.guilds.cache.get(parsed.guildId)
      ? interaction.client.guilds.cache.get(parsed.guildId)
      : interaction.guild;

  const { user, member } = await fetchProfileContext(
    interaction.client,
    guild,
    parsed.userId,
  );

  await interaction.update(
    buildProfileMediaUI(
      parsed.type,
      user,
      member,
      parsed.view,
      guild?.id ?? null,
      parsed.mentionUser,
    ),
  );

  return true;
}
