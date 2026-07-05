import { ChannelType } from 'discord.js';

import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { isFleetMode, isManagerBot } from '@/config/botRole';
import { deployMasterPanel } from '@/music/fleet/masterPanel';
import {
  getGuildPresentPlayers,
} from '@/music/fleet/guildWorkers';
import { buildFleetWorkerInviteRows } from '@/music/fleet/inviteLinks';
import { buildFleetSetupCompletePayload } from '@/commands/music/ui/buildFleetSetupUI';
import {
  ackMusicSlash,
  isMusicSlash,
  respondMusic,
} from '@/music/slashRespond';
import { logger } from '@/utils/logger';
import {
  assertPanelPermissions,
  resolveCategoryFromArgs,
  resolvePanelChannel,
} from '@/commands/music/commands/setup';

async function runFleetSetup(source: any, category?: any) {
  const guild = source.guild;
  const isSlash = isMusicSlash(source);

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

  if (isSlash) {
    await ackMusicSlash(source);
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

  const panelChannel = await resolvePanelChannel(guild, category);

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

  const categoryNote =
    category?.type === ChannelType.GuildCategory
      ? ` under **${category.name}**`
      : panelChannel.parent
        ? ` under **${panelChannel.parent.name}**`
        : '';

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

export async function execute(interaction: any, category?: any) {
  return runFleetSetup(interaction, category);
}

export async function executePrefix(message: any, args: string[]) {
  const categoryArg = args.join(' ').trim();
  const category = categoryArg ? resolveCategoryFromArgs(message.guild, categoryArg) : null;

  if (categoryArg && !category) {
    return message.reply(
      buildSimpleReply(
        `${icons.cross} Category **${categoryArg}** not found. Use an existing category name or ID.`,
        false,
      ),
    );
  }

  return runFleetSetup(message, category);
}
