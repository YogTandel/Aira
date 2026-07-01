import { MessageFlags, PermissionFlagsBits } from 'discord.js';

import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { getMusicSettings, hasMusicPanel } from '@/music/db/musicDb';
import {
  deployFreshPanel,
  MUSIC_PANEL_CHANNEL_NAME,
  rebindPlayerToPanel,
} from '@/music/panel';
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

  if (!canManageMusicTheme(source)) {
    const denied = buildMusicThemeDeniedReply();
    if (source.deferReply) {
      return source.reply({ ...denied, flags: MessageFlags.Ephemeral });
    }
    return source.reply(denied);
  }

  const me = guild.members.me;
  if (!me?.permissions.has(PermissionFlagsBits.ManageMessages)) {
    const err = buildSimpleReply(
      `${icons.cross} I need **Manage Messages** to reset the panel channel.`,
      true,
    );
    return source.reply?.(err) ?? source.channel.send(err);
  }

  const settings = await getMusicSettings(guild.id);
  if (!hasMusicPanel(settings) && !guild.channels.cache.some((c: any) => c.name === MUSIC_PANEL_CHANNEL_NAME)) {
    const err = buildSimpleReply(
      `${icons.cross} No music panel found. Run \`/music setup\` first.`,
      true,
    );
    return source.reply?.(err) ?? source.channel.send(err);
  }

  const isSlash = Boolean(source.deferReply);
  if (isSlash) {
    await source.deferReply({ flags: MessageFlags.Ephemeral });
  }

  const panelChannel = await resolvePanelChannel(guild, settings);
  if (!panelChannel) {
    const err = buildSimpleReply(
      `${icons.cross} Panel channel is missing. Run \`/music setup\` again.`,
      true,
    );
    return isSlash ? source.editReply(err) : source.reply(err);
  }

  const perms = panelChannel.permissionsFor(me);
  if (!perms?.has(PermissionFlagsBits.ViewChannel | PermissionFlagsBits.SendMessages | PermissionFlagsBits.ManageMessages)) {
    const err = buildSimpleReply(
      `${icons.cross} I need **View**, **Send Messages**, and **Manage Messages** in ${panelChannel}.`,
      true,
    );
    return isSlash ? source.editReply(err) : source.reply(err);
  }

  await deployFreshPanel(client, guild.id, panelChannel);
  await rebindPlayerToPanel(client, guild.id);

  const success = buildSimpleReply(
    `${icons.tick} Music panel reset in ${panelChannel}.`,
    true,
  );

  return isSlash ? source.editReply(success) : source.reply(success);
}

export async function execute(interaction: any) {
  return runReset(interaction);
}

export async function executePrefix(message: any, _args: string[]) {
  return runReset(message);
}
