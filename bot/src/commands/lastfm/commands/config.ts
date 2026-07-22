import { getLastFmLink, setLastFmEnabled } from '@/music/lastfm/db';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

async function applyPower(userId: string, power: string) {
  const enabled = power === 'on';
  const link = await getLastFmLink(userId);

  if (!link) {
    return `${icons.cross} You need to \`/music lastfm login\` (or \`fm login\`) before you can turn scrobbling ${power}.`;
  }

  await setLastFmEnabled(userId, enabled);
  return enabled
    ? `${icons.tick} Scrobbling enabled — I'll track what you listen to.`
    : `${icons.info} Scrobbling disabled.`;
}

export async function execute(interaction: any) {
  const power = interaction.options.getString('power', true);
  const message = await applyPower(interaction.user.id, power);
  await interaction.reply(buildSimpleReply(message, true));
}

export async function executePrefix(message: any, args: string[]) {
  const power = args[0]?.toLowerCase();
  if (power !== 'on' && power !== 'off') {
    return message.reply(buildSimpleReply(`${icons.cross} Usage: \`lastfm config on|off\``, false));
  }

  const result = await applyPower(message.author.id, power);
  await message.reply(buildSimpleReply(result, false));
}
