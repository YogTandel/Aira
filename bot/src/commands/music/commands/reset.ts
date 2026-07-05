import { PermissionFlagsBits } from 'discord.js';

import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { getMusicSettings, hasMusicPanel } from '@/music/db/musicDb';
import {
  MUSIC_PANEL_CHANNEL_NAME,
  redeployMusicPanel,
  rebindPlayerToPanel,
} from '@/music/panel';
import {
  ackMusicSlash,
  isMusicSlash,
  respondMusic,
} from '@/music/slashRespond';
import {
  buildMusicThemeDeniedReply,
  canManageMusicTheme,
} from '@/music/themePermission';

async function resolvePanelChannel(guild: any, settings: Awaited<ReturnType<typeof getMusicSettings>>) {
  if (settings.panelChannelId) {
    const channel = await guild.channels.fetch(settings.panelChannelId).catch(() => null);
    if (channel?.isTextBased?.()) return channel;
  }

  return (
    guild.channels.cache.find(
      (c: any) =>
        c.isTextBased?.() && c.name === MUSIC_PANEL_CHANNEL_NAME,
    ) ?? null
  );
}

async function runReset(source: any) {
  const guild = source.guild;
  const client = source.client;
  const isSlash = isMusicSlash(source);

  if (!canManageMusicTheme(source)) {
    return respondMusic(
      source,
      buildSimpleReply(`${icons.cross} ${buildMusicThemeDeniedReply().content}`, true),
    );
  }

  const me = guild.members.me;
  if (!me?.permissions.has(PermissionFlagsBits.ManageMessages)) {
    const err = buildSimpleReply(
      `${icons.cross} I need **Manage Messages** to reset the panel channel.`,
      true,
    );
    return isSlash ? respondMusic(source, err) : source.channel.send(err);
  }

  if (isSlash) {
    await ackMusicSlash(source);
  }

  const settings = await getMusicSettings(guild.id);
  if (!hasMusicPanel(settings) && !guild.channels.cache.some((c: any) => c.name === MUSIC_PANEL_CHANNEL_NAME)) {
    return respondMusic(
      source,
      buildSimpleReply(
        `${icons.cross} No music panel found. Run \`/music setup\` first.`,
        true,
      ),
    );
  }

  const panelChannel = await resolvePanelChannel(guild, settings);
  if (!panelChannel) {
    return respondMusic(
      source,
      buildSimpleReply(
        `${icons.cross} Panel channel is missing. Run \`/music setup\` again.`,
        true,
      ),
    );
  }

  const perms = panelChannel.permissionsFor(me);
  if (!perms?.has(PermissionFlagsBits.ViewChannel | PermissionFlagsBits.SendMessages | PermissionFlagsBits.ManageMessages)) {
    return respondMusic(
      source,
      buildSimpleReply(
        `${icons.cross} I need **View**, **Send Messages**, and **Manage Messages** in ${panelChannel}.`,
        true,
      ),
    );
  }

  await redeployMusicPanel(client, guild.id, panelChannel);
  await rebindPlayerToPanel(client, guild.id);

  return respondMusic(
    source,
    buildSimpleReply(
      `${icons.tick} Music panel reset in ${panelChannel}.`,
      true,
    ),
  );
}

export async function execute(interaction: any) {
  return runReset(interaction);
}

export async function executePrefix(message: any, _args: string[]) {
  return runReset(message);
}
