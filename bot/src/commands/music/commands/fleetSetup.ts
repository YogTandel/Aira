import { ChannelType } from 'discord.js';

import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { isFleetMode, isManagerBot } from '@/config/botRole';
import { deployMasterPanel } from '@/music/fleet/masterPanel';
import {
  getConfiguredPlayerIds,
  getGuildPresentPlayers,
  playerLabel,
} from '@/music/fleet/guildWorkers';
import {
  ackMusicSlash,
  isMusicSlash,
  respondMusic,
} from '@/music/slashRespond';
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

  await deployMasterPanel(source.client, guild.id, panelChannel);

  const present = await getGuildPresentPlayers(guild);
  const configured = getConfiguredPlayerIds();

  let workerNote = '';
  if (!present.length) {
    workerNote =
      ' No player bots are in this server yet — invite them to enable playback.';
  } else if (present.length < configured.length) {
    workerNote = ` ${present.length}/${configured.length} player bot(s) in server (${present.map(playerLabel).join(', ')}).`;
  } else {
    workerNote = ` All ${present.length} player bots are ready.`;
  }

  const categoryNote =
    category?.type === ChannelType.GuildCategory
      ? ` under **${category.name}**`
      : panelChannel.parent
        ? ` under **${panelChannel.parent.name}**`
        : '';

  return respondMusic(
    source,
    buildSimpleReply(
      `${icons.tick} Fleet panel ready in ${panelChannel}${categoryNote}.${workerNote}`,
      true,
    ),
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
