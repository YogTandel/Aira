import { logger } from '@/utils/logger';
import { MessageFlags } from 'discord.js';
import { env } from '@/config/env';

import { db } from '@/db';
import { and, eq } from 'drizzle-orm';
import { extraOwners, jailedUsers, jailLogs } from '@/db/schema';

import { sendJailLog } from '@/commands/security/jail/utils/sendJailLog';
import { getJailSetup } from '@/commands/security/jail/utils/getJailSetup';

import { buildErrorReply } from '@/commands/automod/ui/ErrorUI';
import { buildJailSuccessUI } from '@/commands/security/jail/ui/add/SuccessUI';
import { buildJailConfirmUI } from '@/commands/security/jail/ui/add/ConfirmUI';
import { buildJailTimeoutUI } from '@/commands/security/jail/ui/add/TimeoutUI';
import { buildJailNotSetupUI } from '@/commands/security/jail/ui/add/NotSetupUI';
import { buildJailChannelUI } from '@/commands/security/jail/ui/add/JailChannelUI';
import { buildJailCancelledUI } from '@/commands/security/jail/ui/add/CancelledUI';
import { buildJailExtraOwnerUI } from '@/commands/security/jail/ui/add/ExtraOwnerUI';
import { buildAlreadyJailedUI } from '@/commands/security/jail/ui/add/AlreadyJailedUI';
import { buildJailInvalidUsageUI } from '@/commands/security/jail/ui/add/InvalidUsageUI';
import { buildJailRoleHierarchyUI } from '@/commands/security/jail/ui/add/RoleHierarchyUI';
import { buildCannotActionDevUI } from '@/commands/moderation/shared/ui/CannotActionDevUI';
import { getGuildPrefix } from '@/utils/getGuildPrefix';

/**
 * ROLE HIERARCHY CHECK
 */
function getUnmanageableRoles(member: any, bot: any) {
  return member.roles.cache
    .filter((r: any) => r.id !== member.guild.id && r.position >= bot.roles.highest.position)
    .map((r: any) => `<@&${r.id}>`);
}

/**
 * EXTRA OWNER CHECK
 */
async function isExtraOwner(guildId: string, userId: string) {
  const result = await db
    .select({ id: extraOwners.id })
    .from(extraOwners)
    .where(and(eq(extraOwners.guildId, guildId), eq(extraOwners.userId, userId)))
    .limit(1);

  return result.length > 0;
}

/**
 * MAIN JAIL LOGIC
 */
async function performJail(
  guild: any,
  member: any,
  moderator: any,
  reason: string,
  setup: any,
  client: any,
) {
  const guildId = guild.id;

  /**
   * STORE ONLY VALID ROLES
   */
  const previousRoles = member.roles.cache
    .filter((r: any) => r.id !== guild.id && r.id !== setup.role.id)
    .map((r: any) => r.id);

  /**
   * REMOVE ROLES (SAFE)
   */
  const removableRoles = previousRoles.filter((roleId: string) => {
    const role = guild.roles.cache.get(roleId);
    return role && role.position < guild.members.me.roles.highest.position;
  });

  if (removableRoles.length > 0) {
    await member.roles.remove(removableRoles);
  }

  /**
   * ADD QUARANTINE
   */
  await member.roles.add(setup.role.id);

  /**
   * SAVE DB
   */
  await db.insert(jailedUsers).values({
    guildId,
    userId: member.id,
    jailedBy: moderator.id,
    reason,
    previousRoles,
  });

  await db.insert(jailLogs).values({
    guildId,
    userId: member.id,
    action: 'jail',
    moderatorId: moderator.id,
    reason,
  });

  /**
   * SEND LOG
   */
  await sendJailLog(client, guild, 'jail', `<@${member.id}>`, `<@${moderator.id}>`, reason);

  /**
   * SEND IN JAIL CHANNEL
   */
  const jailChannel = guild.channels.cache.get(setup.channel.id);

  if (jailChannel?.isTextBased()) {
    try {
      await jailChannel.send({
        components: [buildJailChannelUI(client, `<@${member.id}>`, `<@${moderator.id}>`, reason)],
        flags: MessageFlags.IsComponentsV2,
      });
    } catch (err) {
      logger.error('Failed to send jail UI:', err);
    }
  }
}

/**
 * SLASH COMMAND
 */
export async function execute(interaction: any) {
  const target = interaction.options.getUser('user');
  const reason = interaction.options.getString('reason') || 'No reason';
  const prefix = await getGuildPrefix(interaction.guildId);

  if (!target) {
    return interaction.reply({
      components: [buildJailInvalidUsageUI(interaction.client, interaction.user, prefix)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const guild = interaction.guild;
  const member = await guild.members.fetch(target.id).catch(() => null);

  if (!member) {
    return interaction.reply(
      buildErrorReply('Member Not Found', 'That user is not in this server.'),
    );
  }

  const setup = await getJailSetup(guild);

  if (!setup) {
    return interaction.reply({
      components: [buildJailNotSetupUI(interaction.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  if (env.DEVS_IDS.includes(target.id)) {
    return interaction.reply({
      components: [buildCannotActionDevUI('Jail', target)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * ROLE HIERARCHY
   */
  const unmanageable = getUnmanageableRoles(member, guild.members.me);
  if (unmanageable.length > 0) {
    return interaction.reply({
      components: [buildJailRoleHierarchyUI(interaction.client, target, unmanageable)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * EXTRA OWNER
   */
  if (await isExtraOwner(interaction.guildId, target.id)) {
    return interaction.reply({
      components: [buildJailExtraOwnerUI(interaction.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * ALREADY JAILED
   */
  const existing = await db
    .select()
    .from(jailedUsers)
    .where(and(eq(jailedUsers.guildId, guild.id), eq(jailedUsers.userId, target.id)))
    .limit(1);

  if (existing.length > 0) {
    return interaction.reply({
      components: [buildAlreadyJailedUI(interaction.client, guild, target)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * CONFIRM UI
   */
  await interaction.reply({
    components: [buildJailConfirmUI(interaction.client, target, reason)],
    flags: MessageFlags.IsComponentsV2,
  });

  const msg = await interaction.fetchReply();
  let finished = false;

  const collector = msg.createMessageComponentCollector({ time: 60_000 });

  collector.on('collect', async (i: any) => {
    if (i.user.id !== interaction.user.id) {
      return i.reply(
        buildErrorReply('Not Authorized', 'Only the command executor can use this interaction'),
      );
    }

    /**
     * CONFIRM
     */
    if (i.customId === 'confirm_jail') {
      finished = true;
      collector.stop();

      await i.deferUpdate();

      try {
        const freshSetup = await getJailSetup(guild);

        if (!freshSetup) {
          return i.editReply({
            components: [buildJailNotSetupUI(interaction.client)],
          });
        }

        await performJail(guild, member, interaction.user, reason, freshSetup, interaction.client);

        await msg.edit({
          components: [buildJailSuccessUI(interaction.client, target, reason, interaction.user)],
        });
      } catch (err) {
        logger.error('Jail failed:', err);
      }
    }

    /**
     * CANCEL
     */
    if (i.customId === 'cancel_jail') {
      finished = true;
      collector.stop();

      return i.update({
        components: [buildJailCancelledUI(interaction.client, target)],
      });
    }
  });

  /**
   * TIMEOUT
   */
  collector.on('end', async (_: any, reasonEnd: any) => {
    if (!finished && reasonEnd === 'time') {
      await msg.edit({
        components: [buildJailTimeoutUI(interaction.client, target)],
      });
    }
  });
}

/**
 * PREFIX COMMAND
 */
export async function executePrefix(message: any) {
  const target = message.mentions.users.first();
  const prefix = await getGuildPrefix(message.guildId);

  if (!target) {
    return message.reply({
      components: [buildJailInvalidUsageUI(message.client, message.author, prefix)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const reason = message.content.split(' ').slice(2).join(' ') || 'No reason';
  const guild = message.guild;
  const member = await guild.members.fetch(target.id).catch(() => null);

  if (!member) {
    return message.reply(
      buildErrorReply('Member Not Found', 'That user is not in this server.'),
    );
  }

  const setup = await getJailSetup(guild);

  if (!setup) {
    return message.reply({
      components: [buildJailNotSetupUI(message.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  if (env.DEVS_IDS.includes(target.id)) {
    return message.reply({
      components: [buildCannotActionDevUI('Jail', target)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  const existing = await db
    .select()
    .from(jailedUsers)
    .where(and(eq(jailedUsers.guildId, guild.id), eq(jailedUsers.userId, target.id)))
    .limit(1);

  if (existing.length > 0) {
    return message.reply({
      components: [buildAlreadyJailedUI(message.client, guild, target)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const msg = await message.reply({
    components: [buildJailConfirmUI(message.client, target, reason)],
    flags: MessageFlags.IsComponentsV2,
  });

  let finished = false;

  const collector = msg.createMessageComponentCollector({ time: 60_000 });

  collector.on('collect', async (i: any) => {
    if (i.user.id !== message.author.id) {
      return i.reply(
        buildErrorReply('Not Authorized', 'Only the command executor can use this interaction'),
      );
    }

    if (i.customId === 'confirm_jail') {
      finished = true;
      collector.stop();

      await i.deferUpdate();

      /**
       * 🔥 FIX: re-fetch setup
       */
      const freshSetup = await getJailSetup(guild);

      if (!freshSetup) {
        return i.editReply({
          components: [buildJailNotSetupUI(message.client)],
        });
      }

      await performJail(guild, member, message.author, reason, freshSetup, message.client);

      await msg.edit({
        components: [buildJailSuccessUI(message.client, target, reason, message.author)],
      });
    }

    if (i.customId === 'cancel_jail') {
      finished = true;
      collector.stop();

      return i.update({
        components: [buildJailCancelledUI(message.client, target)],
      });
    }
  });

  collector.on('end', async (_: any, reasonEnd: any) => {
    if (!finished && reasonEnd === 'time') {
      await msg.edit({
        components: [buildJailTimeoutUI(message.client, target)],
      });
    }
  });
}
