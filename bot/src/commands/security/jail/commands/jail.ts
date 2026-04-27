import { icons } from '@/utils/icons';
import { logger } from '@/utils/logger';
import { MessageFlags } from 'discord.js';

import { db } from '@/db';
import { and, eq } from 'drizzle-orm';
import { extraOwners, jailedUsers, jailLogs } from '@/db/schema';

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

/**
 * GET SETUP
 */
function getJailSetup(guild: any) {
  const role = guild.roles.cache.find((r: any) => r.name === 'Quarantine');
  const channel = guild.channels.cache.find((c: any) => c.name === 'jail');

  if (!role || !channel) return null;
  return { role, channel };
}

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
   * SAVE PREVIOUS ROLES
   */
  const previousRoles = member.roles.cache
    .filter((r: any) => r.id !== guild.id)
    .map((r: any) => r.id);

  /**
   * APPLY ROLE CHANGES
   */
  await member.roles.remove(previousRoles);
  await member.roles.add(setup.role.id);

  /**
   * SAVE TO DB
   */
  await db.insert(jailedUsers).values({
    guildId,
    userId: member.id,
    jailedBy: moderator.id,
    reason,
    previousRoles,
  });

  /**
   * LOG ENTRY
   */
  await db.insert(jailLogs).values({
    guildId,
    userId: member.id,
    action: 'jail',
    moderatorId: moderator.id,
    reason,
  });

  /**
   * SEND UI IN JAIL CHANNEL
   */
  const jailChannel = guild.channels.cache.get(setup.channel.id);

  if (jailChannel && jailChannel.isTextBased()) {
    try {
      await jailChannel.send({
        content: `<@${member.id}>`,
        embeds: [buildJailChannelUI(client, member, moderator, reason)],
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

  const member = await interaction.guild.members.fetch(target.id);

  /**
   * SETUP CHECK
   */
  const setup = getJailSetup(interaction.guild);
  if (!setup) {
    return interaction.reply({
      components: [buildJailNotSetupUI(interaction.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * ROLE HIERARCHY CHECK
   */
  const unmanageable = getUnmanageableRoles(member, interaction.guild.members.me);
  if (unmanageable.length > 0) {
    return interaction.reply({
      components: [buildJailRoleHierarchyUI(interaction.client, target, unmanageable)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * EXTRA OWNER CHECK
   */
  if (await isExtraOwner(interaction.guildId, target.id)) {
    return interaction.reply({
      components: [buildJailExtraOwnerUI(interaction.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * ALREADY JAILED CHECK
   */
  const existing = await db
    .select()
    .from(jailedUsers)
    .where(and(eq(jailedUsers.guildId, interaction.guildId), eq(jailedUsers.userId, target.id)))
    .limit(1);

  if (existing.length > 0) {
    return interaction.reply({
      components: [buildAlreadyJailedUI(interaction.client, interaction.guild, target)],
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
      return i.reply({
        content: `${icons.cross} You cannot use this interaction.`,
        flags: MessageFlags.Ephemeral,
      });
    }

    if (i.customId === 'confirm_jail') {
      finished = true;
      collector.stop();

      await performJail(
        interaction.guild,
        member,
        interaction.user,
        reason,
        setup,
        interaction.client,
      );

      return i.update({
        components: [buildJailSuccessUI(interaction.client, target, reason, interaction.user)],
      });
    }

    if (i.customId === 'cancel_jail') {
      finished = true;
      collector.stop();

      return i.update({
        components: [buildJailCancelledUI(interaction.client, target)],
      });
    }
  });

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

  if (!target) {
    return message.reply({
      components: [buildJailInvalidUsageUI(message.client, message.author)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const reason = message.content.split(' ').slice(2).join(' ') || 'No reason';
  const member = await message.guild.members.fetch(target.id);

  const setup = getJailSetup(message.guild);
  if (!setup) {
    return message.reply({
      components: [buildJailNotSetupUI(message.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const unmanageable = getUnmanageableRoles(member, message.guild.members.me);
  if (unmanageable.length > 0) {
    return message.reply({
      components: [buildJailRoleHierarchyUI(message.client, target, unmanageable)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  if (await isExtraOwner(message.guildId, target.id)) {
    return message.reply({
      components: [buildJailExtraOwnerUI(message.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * ALREADY JAILED CHECK
   */
  const existing = await db
    .select()
    .from(jailedUsers)
    .where(and(eq(jailedUsers.guildId, message.guildId), eq(jailedUsers.userId, target.id)))
    .limit(1);

  if (existing.length > 0) {
    return message.reply({
      components: [buildAlreadyJailedUI(message.client, message.guild, target)],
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
      return i.reply({
        content: `${icons.cross} You cannot use this interaction.`,
        flags: MessageFlags.Ephemeral,
      });
    }

    if (i.customId === 'confirm_jail') {
      finished = true;
      collector.stop();

      await performJail(message.guild, member, message.author, reason, setup, message.client);

      return i.update({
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
