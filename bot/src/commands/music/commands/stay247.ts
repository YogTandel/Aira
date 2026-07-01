import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { setStay247, isStay247Enabled } from '@/music/db/musicDb';
import { assertVoice, getOrCreateMusicPlayer } from '@/music/utils';
import { setIdleVoiceStatus } from '@/music/voiceChannelStatus';

export async function run(source: any, enabled?: boolean | null) {
  const member = source.member ?? source.guild?.members?.cache?.get(source.user?.id ?? source.author?.id);
  const guildId = source.guild.id;
  const client = source.client;

  const current = await isStay247Enabled(guildId);
  const next = enabled ?? !current;
  await setStay247(guildId, next);

  if (next) {
    const voice = assertVoice(member);
    if (voice.ok) {
      const player = getOrCreateMusicPlayer(
        client,
        guildId,
        voice.channel.id,
        source.channel?.id,
      );
      if (player) {
        await setIdleVoiceStatus(client, player);
      }
    }
  }

  const message = next
    ? `${icons.music} **24/7 mode enabled.** I'll stay in voice and stop when the channel is empty.`
    : `${icons.music} **24/7 mode disabled.** I'll leave when the queue ends.`;

  return source.reply(buildSimpleReply(message, false));
}

export async function execute(interaction: any) {
  const enabled = interaction.options.getBoolean('enabled');
  return run(interaction, enabled);
}

export async function executePrefix(message: any, args: string[]) {
  const raw = args[0]?.toLowerCase();
  let enabled: boolean | null = null;

  if (raw === 'on' || raw === 'enable' || raw === 'true') enabled = true;
  if (raw === 'off' || raw === 'disable' || raw === 'false') enabled = false;

  return run(message, enabled);
}
