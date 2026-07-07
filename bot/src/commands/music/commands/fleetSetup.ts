import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { isFleetMode, isManagerBot } from '@/config/botRole';
import { deployMasterPanel } from '@/music/fleet/masterPanel';
import { getGuildPresentPlayers, hasFleetWorkerInGuild } from '@/music/fleet/guildWorkers';
import { buildFleetWorkerInviteRows } from '@/music/fleet/inviteLinks';
import {
  buildFleetSetupCompletePayload,
  buildFleetSetupMissingWorkersPayload,
} from '@/commands/music/ui/buildFleetSetupUI';
import {
  ackMusicSlash,
  isMusicSlash,
  respondMusic,
} from '@/music/slashRespond';
import { logger } from '@/utils/logger';
import {
  assertPanelPermissions,
  resolvePanelChannel,
} from '@/commands/music/commands/setup';
import { getMusicSettings } from '@/music/db/musicDb';

async function resolveExistingPanelChannel(guild: any) {
  const settings = await getMusicSettings(guild.id);
  if (settings.panelChannelId) {
    const channel = await guild.channels.fetch(settings.panelChannelId).catch(() => null);
    if (channel?.isTextBased?.()) return channel;
  }

  return resolvePanelChannel(guild);
}

async function runFleetSetup(source: any) {
  const guild = source.guild;
  const isSlash = isMusicSlash(source);

  if (isSlash) {
    await ackMusicSlash(source);
  }

  if (!isManagerBot()) {
    return respondMusic(
      source,
      buildSimpleReply(`${icons.cross} Fleet setup runs on the main Aira bot only.`, true),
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

  const perms = assertPanelPermissions(source, guild);
  if (!perms.ok) {
    if (perms.denied) {
      const { buildMusicThemeDeniedReply } = await import('@/music/themePermission');
      return respondMusic(
        source,
        buildSimpleReply(`${icons.cross} ${buildMusicThemeDeniedReply().content}`, true),
      );
    }
    return isSlash ? respondMusic(source, perms.error) : source.channel.send(perms.error);
  }

  const present = await getGuildPresentPlayers(guild);
  if (!present.includes('0')) {
    return respondMusic(
      source,
      buildSimpleReply(
        `${icons.cross} Main Aira must be in this server before running fleet setup.`,
        true,
      ),
    );
  }

  if (!hasFleetWorkerInGuild(present)) {
    const missingWorkers = buildFleetWorkerInviteRows(present).filter((row) => !row.inGuild);
    return respondMusic(
      source,
      buildFleetSetupMissingWorkersPayload({
        inviteRows: missingWorkers,
        ephemeral: isSlash,
      }),
    );
  }

  const panelChannel = await resolveExistingPanelChannel(guild);
  if (!panelChannel) {
    return respondMusic(
      source,
      buildSimpleReply(
        `${icons.cross} No music channel found. Run \`/music setup\` first to create #aira-music.`,
        true,
      ),
    );
  }

  await panelChannel.permissionOverwrites
    .edit(perms.me.id, {
      ViewChannel: true,
      SendMessages: true,
      ManageMessages: true,
      EmbedLinks: true,
      AttachFiles: true,
      ReadMessageHistory: true,
    })
    .catch(() => null);

  try {
    await deployMasterPanel(source.client, guild.id, panelChannel);
  } catch (err) {
    logger.error('[Music] fleet setup failed:', err);
    return respondMusic(
      source,
      buildSimpleReply(
        `${icons.cross} Could not create the fleet panel. Check my channel permissions and try again.`,
        true,
      ),
    );
  }

  const categoryNote = panelChannel.parent ? ` under **${panelChannel.parent.name}**` : '';
  const inviteRows = buildFleetWorkerInviteRows(present);

  return respondMusic(
    source,
    buildFleetSetupCompletePayload({
      panelChannelMention: `${panelChannel}`,
      categoryNote,
      inviteRows,
      ephemeral: isSlash,
    }),
  );
}

export async function execute(interaction: any) {
  return runFleetSetup(interaction);
}

export async function executePrefix(message: any, _args: string[]) {
  return runFleetSetup(message);
}
