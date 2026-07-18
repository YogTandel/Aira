import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { isFleetMode, isManagerBot } from '@/config/botRole';
import { getGuildPresentPlayers } from '@/music/fleet/guildWorkers';
import { buildFleetWorkerInviteRows } from '@/music/fleet/inviteLinks';
import { buildFleetInvitePayload } from '@/commands/music/ui/buildFleetSetupUI';
import { ackMusicSlash, isMusicSlash, respondMusic } from '@/music/slashRespond';

async function runFleetInvite(source: any) {
  const guild = source.guild;
  const isSlash = isMusicSlash(source);

  if (!isManagerBot()) {
    return respondMusic(
      source,
      buildSimpleReply(
        `${icons.cross} Fleet invite links are only available on the main Aira bot.`,
        true,
      ),
    );
  }

  if (!isFleetMode()) {
    return respondMusic(
      source,
      buildSimpleReply(
        `${icons.cross} Fleet mode is not configured. Add worker bot IDs to the manager \`.env\` first.`,
        true,
      ),
    );
  }

  if (isSlash) {
    await ackMusicSlash(source);
  }

  const present = await getGuildPresentPlayers(guild);
  const inviteRows = buildFleetWorkerInviteRows(present);

  return respondMusic(
    source,
    buildFleetInvitePayload({
      inviteRows,
      ephemeral: isSlash,
    }),
  );
}

export async function execute(interaction: any) {
  return runFleetInvite(interaction);
}

export async function executePrefix(message: any, _args: string[]) {
  return runFleetInvite(message);
}
