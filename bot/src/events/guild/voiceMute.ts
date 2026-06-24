import { logger } from '@/utils/logger';
import { buildMuteVoiceBlockedJoinDMUI } from '@/commands/moderation/mutevoice/ui/BlockedJoinDMUI';

const MUTE_ROLE_NAME = 'Voice Mute';

export default async function voiceMuteHandler(oldState: any, newState: any) {
  try {
    // Only care about users joining a voice channel
    if (!newState.channelId || oldState.channelId === newState.channelId) return;
    if (!newState.guild) return;

    const member = newState.member;
    if (!member || member.user.bot) return;

    const guild = newState.guild;

    // Check if the member has the Voice Mute role
    const muteRole = guild.roles.cache.find((r: any) => r.name === MUTE_ROLE_NAME);
    if (!muteRole) return;

    if (!member.roles.cache.has(muteRole.id)) return;

    // Disconnect the user from the voice channel
    await member.voice.disconnect('User is voice muted');

    // DM the user
    try {
      await member.user.send({
        components: [buildMuteVoiceBlockedJoinDMUI(guild)],
      });
    } catch {
      // User may have DMs disabled — silently fail
    }
  } catch (err) {
    logger.error(`[VoiceMute Handler] ${(err as Error).message}`);
  }
}
