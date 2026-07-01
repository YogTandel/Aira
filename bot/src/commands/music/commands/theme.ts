import { MessageFlags } from 'discord.js';

import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { getMusicSettings, setMusicSettings } from '@/music/db/musicDb';
import { refreshPanelForTheme } from '@/music/panel';
import {
  ackMusicSlash,
  isMusicSlash,
  respondMusic,
  MUSIC_SLASH_FILE_ACK_FLAGS,
} from '@/music/slashRespond';
import {
  formatModeLabel,
  formatThemeLabel,
  isValidMusicCardMode,
  isValidMusicTheme,
  MUSIC_CARD_MODES,
  MUSIC_THEMES,
  type MusicCardMode,
  type MusicTheme,
} from '@/music/themes';
import {
  buildMusicThemeDeniedReply,
  canManageMusicTheme,
} from '@/music/themePermission';
import { renderThemePreview } from '@/music/themePreview';

export type ThemeCommandInput = {
  theme?: string;
  mode?: string;
  preview?: boolean;
};

function parsePrefixArgs(args: string[]): ThemeCommandInput {
  const result: ThemeCommandInput = {};

  for (const raw of args) {
    const value = raw.toLowerCase();
    if (value === 'preview') result.preview = true;
    else if (isValidMusicTheme(value)) result.theme = value;
    else if (isValidMusicCardMode(value)) result.mode = value;
  }

  return result;
}

function resolveTargetSettings(
  current: { theme: MusicTheme; mode: MusicCardMode },
  input: ThemeCommandInput,
) {
  const theme =
    input.theme && isValidMusicTheme(input.theme) ? input.theme : current.theme;
  const mode =
    input.mode && isValidMusicCardMode(input.mode) ? input.mode : current.mode;

  return { theme, mode };
}

async function sendThemePreview(
  source: any,
  theme: MusicTheme,
  mode: MusicCardMode,
) {
  const buffer = await renderThemePreview(theme, mode);

  return respondMusic(source, {
    content: [
      `${icons.music} **Theme preview**`,
      `> **${formatThemeLabel(theme)}** · **${formatModeLabel(mode)}**`,
      `> This is a preview only — nothing was saved.`,
    ].join('\n'),
    files: [{ attachment: buffer, name: 'theme-preview.png' }],
  });
}

export async function run(source: any, input: ThemeCommandInput = {}) {
  const isSlash = isMusicSlash(source);

  if (isSlash) {
    await ackMusicSlash(source, MUSIC_SLASH_FILE_ACK_FLAGS);
  }

  const guildId = source.guild.id;
  const current = await getMusicSettings(guildId);
  const hasTheme = Boolean(input.theme);
  const hasMode = Boolean(input.mode);
  const isPreview = input.preview === true;

  if (!hasTheme && !hasMode && !isPreview) {
    return respondMusic(
      source,
      buildSimpleReply(
        [
          `${icons.music} **Music card settings**`,
          `> Theme: **${formatThemeLabel(current.theme)}**`,
          `> Mode: **${formatModeLabel(current.mode)}**`,
          '',
          `> Themes: ${MUSIC_THEMES.map(formatThemeLabel).join(', ')}`,
          `> Modes: ${MUSIC_CARD_MODES.map(formatModeLabel).join(', ')}`,
          `> Add \`preview: true\` (or \`preview\` in prefix) to preview without saving.`,
        ].join('\n'),
        isSlash,
      ),
    );
  }

  const target = resolveTargetSettings(current, input);

  if (isPreview) {
    return sendThemePreview(source, target.theme, target.mode);
  }

  if (!canManageMusicTheme(source)) {
    const denied = buildMusicThemeDeniedReply();
    return respondMusic(
      source,
      buildSimpleReply(`${icons.cross} ${denied.content}`, isSlash),
    );
  }

  const updates: { theme?: MusicTheme; mode?: MusicCardMode } = {};

  if (input.theme) {
    if (!isValidMusicTheme(input.theme)) {
      return respondMusic(
        source,
        buildSimpleReply(
          `${icons.cross} Invalid theme. Choose: ${MUSIC_THEMES.map(formatThemeLabel).join(', ')}`,
          isSlash,
        ),
      );
    }
    updates.theme = input.theme;
  }

  if (input.mode) {
    if (!isValidMusicCardMode(input.mode)) {
      return respondMusic(
        source,
        buildSimpleReply(
          `${icons.cross} Invalid mode. Choose: ${MUSIC_CARD_MODES.map(formatModeLabel).join(', ')}`,
          isSlash,
        ),
      );
    }
    updates.mode = input.mode;
  }

  if (!updates.theme && !updates.mode) {
    return respondMusic(
      source,
      buildSimpleReply(`${icons.cross} Provide a theme and/or mode to save.`, isSlash),
    );
  }

  await setMusicSettings(guildId, updates);
  await refreshPanelForTheme(source.client, guildId).catch(() => null);
  const saved = await getMusicSettings(guildId);

  const changed = [
    updates.theme ? `theme **${formatThemeLabel(saved.theme)}**` : null,
    updates.mode ? `mode **${formatModeLabel(saved.mode)}**` : null,
  ]
    .filter(Boolean)
    .join(' and ');

  return respondMusic(
    source,
    buildSimpleReply(
      `${icons.tick} Music card ${changed} saved for this server.`,
      isSlash,
    ),
  );
}

export async function execute(interaction: any) {
  return run(interaction, {
    theme: interaction.options.getString('theme') ?? undefined,
    mode: interaction.options.getString('mode') ?? undefined,
    preview: interaction.options.getBoolean('preview') ?? false,
  });
}

export async function executePrefix(message: any, args: string[]) {
  return run(message, parsePrefixArgs(args));
}
