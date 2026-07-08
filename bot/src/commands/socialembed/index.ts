import {
  ContainerBuilder,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
  TextDisplayBuilder,
} from 'discord.js';

import { invalidateEmbedSettingsCache } from '@/social/embed/cache';
import { isEmbedEnabledForGuild, setEmbedEnabled } from '@/social/embed/db';
import { renderFixedLinkContent } from '@/social/embed/render';
import { rewriteUrl } from '@/social/embed/rewrite';
import { buildPrefixMentionReply, buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

export const aliases = ['socialembed', 'fixlink', 'embedfix'];

export const data = new SlashCommandBuilder()
  .setName('socialembed')
  .setDescription('Fix social media link embeds in Discord')
  .addSubcommand((sub) =>
    sub.setName('help').setDescription('Show how social embed fixing works'),
  )
  .addSubcommand((sub) =>
    sub
      .setName('fix')
      .setDescription('Rewrite a social URL for better Discord embeds')
      .addStringOption((opt) =>
        opt.setName('url').setDescription('Social media URL to fix').setRequired(true),
      ),
  )
  .addSubcommand((sub) =>
    sub.setName('toggle').setDescription('Enable or disable automatic link fixing in this server'),
  );

function buildHelpContent() {
  return [
    `${icons.youtube} **Social Embed Fixer**`,
    '',
    '> Automatically rewrites social links so Discord shows rich previews.',
    '',
    '**Supported:** YouTube, Twitch, X/Twitter, Kick, Instagram',
    '',
    '> Add `fxignore` to your message to skip auto-fix.',
    '> Use `/socialembed fix url:<link>` to fix a link manually.',
    '> Admins: `/socialembed toggle` to enable/disable in this server.',
    '',
    '> See `/social` for all social commands.',
    '',
    '> Prefix: `socialembed fix <url>` · `socialembed toggle`',
  ].join('\n');
}

function buildHelpUI() {
  const container = new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(buildHelpContent()),
  );

  return {
    components: [container],
    flags: MessageFlags.IsComponentsV2,
  };
}

export async function execute(interaction: any) {
  const sub = interaction.options.getSubcommand();

  if (sub === 'help') {
    return interaction.reply(buildHelpUI());
  }

  if (sub === 'fix') {
    const url = interaction.options.getString('url', true);
    const fixed = rewriteUrl(url);
    if (!fixed) {
      return interaction.reply(
        buildSimpleReply(
          `${icons.cross} That URL is not a supported YouTube, Twitch, X, Kick, or Instagram link.`,
          true,
        ),
      );
    }

    const content = renderFixedLinkContent([fixed]);
    return interaction.reply({ content, allowedMentions: { parse: [] } });
  }

  if (sub === 'toggle') {
    if (!interaction.guild) {
      return interaction.reply(buildSimpleReply('This command only works in a server.', true));
    }

    const member = interaction.member;
    if (
      interaction.guild.ownerId !== interaction.user.id &&
      !member?.permissions?.has(PermissionFlagsBits.ManageGuild)
    ) {
      return interaction.reply(
        buildSimpleReply(`${icons.cross} You need Manage Server for this.`, true),
      );
    }

    const currently = await isEmbedEnabledForGuild(interaction.guild.id);
    await setEmbedEnabled(interaction.guild.id, !currently);
    invalidateEmbedSettingsCache(interaction.guild.id);

    return interaction.reply(
      buildSimpleReply(
        currently
          ? `${icons.tick} Social embed auto-fix **disabled** for this server.`
          : `${icons.tick} Social embed auto-fix **enabled** for this server.`,
        true,
      ),
    );
  }

  return interaction.reply(buildSimpleReply(`${icons.cross} Unknown subcommand.`, true));
}

export async function executePrefix(message: any, args: string[]) {
  const sub = args[0]?.toLowerCase() ?? 'help';

  if (sub === 'help') {
    return message.reply(buildPrefixMentionReply(message.author, buildHelpContent()));
  }

  if (sub === 'toggle') {
    if (!message.guild) {
      return message.reply(
        buildPrefixMentionReply(message.author, `${icons.cross} Use this in a server.`),
      );
    }
    const member = message.member;
    if (!member?.permissions?.has(PermissionFlagsBits.ManageGuild)) {
      return message.reply(
        buildPrefixMentionReply(
          message.author,
          `${icons.cross} You need **Manage Server** to use this.`,
        ),
      );
    }
    const { isEmbedEnabledForGuild, setEmbedEnabled: setEnabled } = await import(
      '@/social/embed/db'
    );
    const currently = await isEmbedEnabledForGuild(message.guild.id);
    await setEnabled(message.guild.id, !currently);
    invalidateEmbedSettingsCache(message.guild.id);
    return message.reply(
      buildPrefixMentionReply(
        message.author,
        currently
          ? `${icons.tick} Social embed auto-fix **disabled** for this server.`
          : `${icons.tick} Social embed auto-fix **enabled** for this server.`,
      ),
    );
  }

  const url = sub === 'fix' ? args[1] : args.find((a) => a.startsWith('http'));
  if (!url) {
    return message.reply(buildPrefixMentionReply(message.author, buildHelpContent()));
  }

  const fixed = rewriteUrl(url);
  if (!fixed) {
    return message.reply(
      buildPrefixMentionReply(
        message.author,
        `${icons.cross} Unsupported social media URL.`,
      ),
    );
  }

  const content = renderFixedLinkContent([fixed]);
  return message.reply({ content, allowedMentions: { parse: [] } });
}
