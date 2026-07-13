import { MessageFlags } from 'discord.js';
import { env } from '@/config/env';

import { db } from '@/db';
import { and, eq } from 'drizzle-orm';
import { extraOwners, jailedUsers } from '@/db/schema';

import { getJailSetup } from '@/commands/security/jail/utils/getJailSetup';
import { setPendingJail } from '@/commands/security/jail/utils/pendingJail';

import { buildErrorReply } from '@/commands/automod/ui/ErrorUI';
import { buildJailConfirmUI } from '@/commands/security/jail/ui/add/ConfirmUI';
import { buildJailNotSetupUI } from '@/commands/security/jail/ui/add/NotSetupUI';
import { buildJailExtraOwnerUI } from '@/commands/security/jail/ui/add/ExtraOwnerUI';
import { buildAlreadyJailedUI } from '@/commands/security/jail/ui/add/AlreadyJailedUI';
import { buildJailInvalidUsageUI } from '@/commands/security/jail/ui/add/InvalidUsageUI';
import { buildJailRoleHierarchyUI } from '@/commands/security/jail/ui/add/RoleHierarchyUI';
import { buildCannotActionDevUI } from '@/commands/moderation/shared/ui/CannotActionDevUI';
import { getGuildPrefix } from '@/utils/getGuildPrefix';

function getUnmanageableRoles(member: any, bot: any) {
  return member.roles.cache
    .filter((r: any) => r.id !== member.guild.id && r.position >= bot.roles.highest.position)
    .map((r: any) => `<@&${r.id}>`);
}

async function isExtraOwner(guildId: string, userId: string) {
  const result = await db
    .select({ id: extraOwners.id })
    .from(extraOwners)
    .where(and(eq(extraOwners.guildId, guildId), eq(extraOwners.userId, userId)))
    .limit(1);

  return result.length > 0;
}

async function prepareJailTarget(options: {
  client: any;
  guild: any;
  target: any;
  moderatorId: string;
  reason: string;
  prefix: string;
  userForUsage: any;
}) {
  const { client, guild, target, moderatorId, reason, prefix, userForUsage } = options;

  if (!target) {
    return {
      ok: false as const,
      reply: {
        components: [buildJailInvalidUsageUI(client, userForUsage, prefix)],
        flags: MessageFlags.IsComponentsV2,
      },
    };
  }

  const member = await guild.members.fetch(target.id).catch(() => null);
  if (!member) {
    return { ok: false as const, reply: buildErrorReply('Member Not Found', 'That user is not in this server.') };
  }

  const setup = await getJailSetup(guild);
  if (!setup) {
    return {
      ok: false as const,
      reply: {
        components: [buildJailNotSetupUI(client)],
        flags: MessageFlags.IsComponentsV2,
      },
    };
  }

  if (env.DEVS_IDS.includes(target.id)) {
    return {
      ok: false as const,
      reply: {
        components: [buildCannotActionDevUI('Jail', target)],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      },
    };
  }

  const unmanageable = getUnmanageableRoles(member, guild.members.me);
  if (unmanageable.length > 0) {
    return {
      ok: false as const,
      reply: {
        components: [buildJailRoleHierarchyUI(client, target, unmanageable)],
        flags: MessageFlags.IsComponentsV2,
      },
    };
  }

  if (await isExtraOwner(guild.id, target.id)) {
    return {
      ok: false as const,
      reply: {
        components: [buildJailExtraOwnerUI(client)],
        flags: MessageFlags.IsComponentsV2,
      },
    };
  }

  const existing = await db
    .select()
    .from(jailedUsers)
    .where(and(eq(jailedUsers.guildId, guild.id), eq(jailedUsers.userId, target.id)))
    .limit(1);

  if (existing.length > 0) {
    return {
      ok: false as const,
      reply: {
        components: [buildAlreadyJailedUI(client, guild, target)],
        flags: MessageFlags.IsComponentsV2,
      },
    };
  }

  setPendingJail({
    guildId: guild.id,
    targetId: target.id,
    moderatorId,
    reason,
  });

  return {
    ok: true as const,
    reply: {
      components: [buildJailConfirmUI(client, target, reason)],
      flags: MessageFlags.IsComponentsV2,
    },
  };
}

export async function execute(interaction: any) {
  const target = interaction.options.getUser('user');
  const reason = interaction.options.getString('reason') || 'No reason';
  const prefix = await getGuildPrefix(interaction.guildId);

  const prepared = await prepareJailTarget({
    client: interaction.client,
    guild: interaction.guild,
    target,
    moderatorId: interaction.user.id,
    reason,
    prefix,
    userForUsage: interaction.user,
  });

  return interaction.reply(prepared.reply);
}

export async function executePrefix(message: any) {
  const target = message.mentions.users.first();
  const prefix = await getGuildPrefix(message.guildId);
  const reason = message.content.split(' ').slice(2).join(' ') || 'No reason';

  const prepared = await prepareJailTarget({
    client: message.client,
    guild: message.guild,
    target,
    moderatorId: message.author.id,
    reason,
    prefix,
    userForUsage: message.author,
  });

  return message.reply(prepared.reply);
}
