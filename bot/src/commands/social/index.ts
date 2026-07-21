import {
  ContainerBuilder,
  MessageFlags,
  SlashCommandBuilder,
  SlashCommandSubcommandGroupBuilder,
  TextDisplayBuilder,
} from 'discord.js';

import { buildSocialHelpContent } from '@/commands/social/helpContent';
import {
  autocompletePlatform,
  buildPlatformGroup,
  executePlatform,
  executePlatformPrefix,
  PLATFORM_CONFIGS,
  type PlatformConfig,
} from '@/commands/social/platformCommand';
import type { NotifyPlatform } from '@/social/notify/db';
import { buildPrefixMentionReply, buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

// Kept for prefix/no-prefix users so old habits (`!yt`, `!kicklive`, `!twitter`, …)
// keep working after youtube/twitch/kicklive/x/instagram were merged into `/social`.
const PREFIX_ALIAS_TO_PLATFORM: Record<string, NotifyPlatform> = {
  youtube: 'youtube',
  yt: 'youtube',
  twitch: 'twitch',
  kicklive: 'kick',
  kickstream: 'kick',
  x: 'x',
  twitter: 'x',
  instagram: 'instagram',
  insta: 'instagram',
  ig: 'instagram',
};

export const aliases = ['socialhelp', ...Object.keys(PREFIX_ALIAS_TO_PLATFORM)];

const data = new SlashCommandBuilder()
  .setName('social')
  .setDescription('Social media notifications & embed fixing: YouTube, Twitch, Kick, X, Instagram')
  .addSubcommand((sub) =>
    sub.setName('help').setDescription('Show all social notification commands'),
  );

for (const config of PLATFORM_CONFIGS) {
  data.addSubcommandGroup((group: SlashCommandSubcommandGroupBuilder) =>
    buildPlatformGroup(group, config),
  );
}

export { data };

function buildSocialHelpUI() {
  const container = new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(buildSocialHelpContent()),
  );

  return {
    components: [container],
    flags: MessageFlags.IsComponentsV2,
  };
}

function findConfig(name: string | null | undefined): PlatformConfig | undefined {
  if (!name) return undefined;
  return PLATFORM_CONFIGS.find((c) => c.commandName === name || c.platform === name);
}

export async function execute(interaction: any) {
  const groupName = interaction.options.getSubcommandGroup(false);

  if (!groupName) {
    return interaction.reply(buildSocialHelpUI());
  }

  const config = findConfig(groupName);
  if (!config) {
    return interaction.reply(buildSimpleReply(`${icons.cross} Unknown platform.`, true));
  }

  return executePlatform(config, interaction);
}

export async function executePrefix(message: any, args: string[], name?: string) {
  const directPlatform = name ? PREFIX_ALIAS_TO_PLATFORM[name.toLowerCase()] : undefined;

  if (directPlatform) {
    const config = PLATFORM_CONFIGS.find((c) => c.platform === directPlatform)!;
    return executePlatformPrefix(config, message, args);
  }

  const [maybePlatform, ...rest] = args;
  const sub = maybePlatform?.toLowerCase();

  if (!sub || sub === 'help') {
    return message.reply(buildPrefixMentionReply(message.author, buildSocialHelpContent()));
  }

  const config = findConfig(sub);
  if (!config) {
    return message.reply(
      buildPrefixMentionReply(
        message.author,
        `${icons.cross} Unknown platform \`${sub}\`. Try \`social help\`.`,
      ),
    );
  }

  return executePlatformPrefix(config, message, rest);
}

export async function autocomplete(interaction: any) {
  const groupName = interaction.options.getSubcommandGroup(false);
  const config = findConfig(groupName);
  if (!config) return interaction.respond([]);
  return autocompletePlatform(config, interaction);
}
