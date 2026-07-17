import { PermissionFlagsBits } from 'discord.js';

import {
  getGreetingSettings,
  resetGreetingKind,
  setGreetingSettings,
} from '@/greeting/db/greetingDb';
import { handleGreetingTestPreview } from '@/greeting/handlers/interactions';
import type { GreetingKind } from '@/greeting/types';
import { buildGreetingConfigUI } from '@/greeting/ui/buildConfigUI';
import { buildGreetingSetupUI } from '@/greeting/ui/buildSetupUI';
import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';

function isAdmin(member: any) {
  return member?.permissions?.has(PermissionFlagsBits.Administrator);
}

async function replyTarget(target: any, payload: any, ephemeral = false) {
  if (target.reply) {
    if (payload.components && !payload.flags) {
      const { MessageFlags } = await import('discord.js');
      payload.flags = MessageFlags.IsComponentsV2 | (ephemeral ? MessageFlags.Ephemeral : 0);
    }
    return target.reply(payload);
  }
  return target.channel?.send(payload);
}

export async function runGreetingSubcommand(
  target: any,
  kind: GreetingKind,
  sub: string,
  args: string[] = [],
  isPrefix = false,
) {
  const guild = target.guild;
  const member = target.member;
  if (!guild || !member) {
    return replyTarget(target, buildSimpleReply(`${icons.cross} Server only.`, isPrefix), isPrefix);
  }

  const label = kind === 'welcome' ? 'Welcome' : 'Farewell';
  const cmd = kind === 'welcome' ? 'greet' : 'farewell';

  if (sub === 'test') {
    return handleGreetingTestPreview(target, kind);
  }

  if (!isAdmin(member)) {
    return replyTarget(
      target,
      buildSimpleReply(`${icons.cross} You need **Administrator** for \`/${cmd}\`.`, isPrefix),
      isPrefix,
    );
  }

  if (sub === 'setup') {
    const settings = await getGreetingSettings(guild.id);
    const config = kind === 'welcome' ? settings.welcome : settings.farewell;
    if (config.channelId) {
      return replyTarget(
        target,
        buildSimpleReply(
          `${icons.info} ${label} is already configured. Use \`/${cmd} config\` or \`/${cmd} reset\` first.`,
          isPrefix,
        ),
        isPrefix,
      );
    }

    const userId = target.user?.id || target.author?.id;
    return replyTarget(target, buildGreetingSetupUI(kind, userId), isPrefix);
  }

  if (sub === 'config') {
    const settings = await getGreetingSettings(guild.id);
    return replyTarget(target, buildGreetingConfigUI(settings, kind), true);
  }

  if (sub === 'enable') {
    let enabled: boolean;
    if (isPrefix) {
      const raw = (args[0] || '').toLowerCase();
      if (!['on', 'off', 'true', 'false', '1', '0'].includes(raw)) {
        return replyTarget(
          target,
          buildSimpleReply(`${icons.cross} Usage: \`${cmd} enable on|off\``, isPrefix),
          isPrefix,
        );
      }
      enabled = raw === 'on' || raw === 'true' || raw === '1';
    } else {
      enabled = target.options.getBoolean('enabled');
    }

    const patch = kind === 'welcome' ? { welcome: { enabled } } : { farewell: { enabled } };
    await setGreetingSettings(guild.id, patch);
    return replyTarget(
      target,
      buildSimpleReply(
        `${icons.tick} ${label} messages ${enabled ? '**enabled**' : '**disabled**'}.`,
        isPrefix,
      ),
      isPrefix,
    );
  }

  if (sub === 'reset') {
    await resetGreetingKind(guild.id, kind);
    return replyTarget(
      target,
      buildSimpleReply(`${icons.tick} ${label} configuration reset.`, isPrefix),
      isPrefix,
    );
  }

  return replyTarget(
    target,
    buildSimpleReply(
      `${icons.info} Subcommands: \`setup\`, \`config\`, \`test\`, \`enable\`, \`reset\``,
      isPrefix,
    ),
    isPrefix,
  );
}
