import { MessageFlags } from 'discord.js';

import { env } from '@/config/env';
import { logger } from '@/utils/logger';
import { sendCommandLog, sendErrorLog } from '@/utils/webhookLogger';
import { getGuildPrefix } from '@/utils/getGuildPrefix';
import { buildPrefixErrorReply, buildPrefixMentionReply } from '@/ui/SimpleUI';
import { buildCommandCooldownUI } from '@/ui/buildCommandCooldownUI';
import { icons } from '@/utils/icons';
import {
  formatMissingBotPermissionsMessage,
  dmUserMissingBotPermissions,
  isMissingPermissionError,
  resolveBotMember,
} from '@/utils/botPermissions';
import {
  isCooldownTrackedCommand,
  isMentionAllowedCommand,
} from '@/utils/mentionCommandAllowlist';
import { checkMessageCommandCooldown } from '@/utils/messageCommandCooldown';
import { safeReply } from '@/utils/safeReply';

import { getNoPrefixAccess } from '@/commands/np/db/npDb';

function resolveCommand(commands: any, name: string) {
  let command = commands.get(name);
  if (command) return command;

  for (const cmd of commands.values()) {
    if (cmd.aliases?.includes(name)) return cmd;
  }
  return null;
}

export async function handlePrefix(message: any, commands: any, client: any) {
  let ranCommandName: string | null = null;

  try {
    if (!message || message.author?.bot) return;

    const content = message.content.trim();
    if (!content.length) return;

    const guildId = message.guild?.id;
    const prefix = guildId ? await getGuildPrefix(guildId) : env.PREFIX;

    let isNoPrefixUser = false;

    try {
      isNoPrefixUser = await getNoPrefixAccess(message.author.id);
    } catch {
      logger.error('NoPrefix DB error');
    }

    let name: string | undefined;
    let args: string[] = [];
    let usedPrefix = false;
    let usedMention = false;

    if (content.startsWith(prefix)) {
      usedPrefix = true;

      const sliced = content.slice(prefix.length).trim().split(/\s+/);
      name = sliced.shift()?.toLowerCase();
      args = sliced;
    } else if (client?.user?.id) {
      const mentionMatch = content.match(new RegExp(`^<@!?${client.user.id}>\\s+(.+)$`, 's'));
      if (mentionMatch?.[1]) {
        usedMention = true;
        const sliced = mentionMatch[1].trim().split(/\s+/);
        name = sliced.shift()?.toLowerCase();
        args = sliced;
      } else if (isNoPrefixUser) {
        const split = content.split(/\s+/);
        name = split.shift()?.toLowerCase();
        args = split;
      } else {
        return;
      }
    } else if (isNoPrefixUser) {
      const split = content.split(/\s+/);
      name = split.shift()?.toLowerCase();
      args = split;
    } else {
      return;
    }

    if (!name) return;

    // Mention invocations are limited to music + a few select commands.
    if (usedMention && !isMentionAllowedCommand(name)) {
      const known = resolveCommand(commands, name);
      if (!known) return;

      await safeReply(
        message,
        buildPrefixMentionReply(
          message.author,
          [
            `${icons.info} Mention commands are limited to **music**, **spotify**, **lyrics**, **lastfm**, **afk**, and **help**.`,
            `> Try \`@${client.user.username} play <song>\` or use \`${prefix}${name}\` instead.`,
          ].join('\n'),
        ),
      );
      return;
    }

    const command = resolveCommand(commands, name);
    if (!command) return;

    // Some commands (e.g. git) must use the guild prefix — ignore NP / mention.
    if (command.requirePrefix && !usedPrefix) {
      return;
    }

    if (typeof command.executePrefix !== 'function') {
      const slashName = command.data?.name ?? name;
      await safeReply(
        message,
        buildPrefixMentionReply(
          message.author,
          `${icons.info} \`/${slashName}\` is available as a slash command. Type \`/\` and pick **${slashName}**.`,
        ),
      );
      return;
    }

    const canonicalName = String(command.data?.name ?? name).toLowerCase();

    if (isCooldownTrackedCommand(canonicalName)) {
      const cd = checkMessageCommandCooldown(message.author.id);
      if (!cd.allowed) {
        await safeReply(message, {
          components: [buildCommandCooldownUI(client, cd.remaining)],
          flags: MessageFlags.IsComponentsV2,
          allowedMentions: { repliedUser: true },
        });
        return;
      }
    }

    ranCommandName = name;
    await command.executePrefix(message, args, name);

    const mode = usedMention ? 'MN' : usedPrefix ? 'PX' : 'NP';

    logger.info(`${mode}: ${name}`);

    await sendCommandLog({
      command: `${mode} ${name}`,
      user: message.author,
      guild: message.guild ?? { name: 'DM', id: 'N/A' },
      channel: message.channel ?? { name: 'DM', id: 'N/A' },
      client,
    });
  } catch (err) {
    logger.error('Prefix handler error:', err);

    try {
      if (message?.author && !message.author.bot) {
        if (isMissingPermissionError(err)) {
          const botMember = await resolveBotMember(message.guild, client?.user?.id);
          const content = formatMissingBotPermissionsMessage(message.channel, botMember);

          // Always DM the runner so they can tell mods (even if channel reply works).
          await dmUserMissingBotPermissions({
            user: message.author,
            channel: message.channel,
            guild: message.guild,
            botMember,
            commandName: ranCommandName,
            buildPayload: (text) => buildPrefixErrorReply(message.author, text),
          });

          // Best-effort in-channel notice (may also fail with Missing Permissions).
          if (message.channel) {
            await safeReply(message, buildPrefixErrorReply(message.author, content)).catch(
              () => null,
            );
          }
        } else {
          const text =
            err instanceof Error && err.message
              ? err.message
              : 'Something went wrong while running that command.';
          if (message.channel) {
            await safeReply(
              message,
              buildPrefixErrorReply(message.author, `${icons.cross} ${text}`),
            ).catch(() => null);
          }
        }
      }
    } catch (replyErr) {
      logger.error('Failed to send prefix error UI:', replyErr);
    }

    // Missing perms are a channel/role config issue — don't spam the error log channel.
    if (!isMissingPermissionError(err)) {
      await sendErrorLog(err, 'Prefix Handler Error', client);
    }
  }
}
