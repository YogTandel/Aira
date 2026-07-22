import { buildLastFmStatusUI } from '@/commands/lastfm/ui';
import { getLastFmLink } from '@/music/lastfm/db';

export async function execute(interaction: any) {
  const link = await getLastFmLink(interaction.user.id);
  await interaction.reply(buildLastFmStatusUI(link));
}

export async function executePrefix(message: any) {
  const link = await getLastFmLink(message.author.id);
  await message.reply(buildLastFmStatusUI(link, false));
}
