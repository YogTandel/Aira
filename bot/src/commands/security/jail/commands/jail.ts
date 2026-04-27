import { icons } from '@/utils/icons';
import { MessageFlags } from 'discord.js';

import { db } from '@/db';
import { and, eq } from 'drizzle-orm';
import { extraOwners } from '@/db/schema';

import { buildJailSuccessUI } from '@/commands/security/jail/ui/add/SuccessUI';
import { buildJailConfirmUI } from '@/commands/security/jail/ui/add/ConfirmUI';
import { buildJailTimeoutUI } from '@/commands/security/jail/ui/add/TimeoutUI';
import { buildJailNotSetupUI } from '@/commands/security/jail/ui/add/NotSetupUI';
import { buildJailChannelUI } from '@/commands/security/jail/ui/add/JailChannelUI';
import { buildJailCancelledUI } from '@/commands/security/jail/ui/add/CancelledUI';
import { buildJailExtraOwnerUI } from '@/commands/security/jail/ui/add/ExtraOwnerUI';
import { buildJailInvalidUsageUI } from '@/commands/security/jail/ui/add/InvalidUsageUI';
import { buildJailRoleHierarchyUI } from '@/commands/security/jail/ui/add/RoleHierarchyUI';

/**
 * CHECK IF JAIL SETUP EXISTS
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
 * EXTRA OWNER CHECK (DB)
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
   * ROLE HIERARCHY
   */
  const unmanageable = getUnmanageableRoles(member, interaction.guild.members.me);
  if (unmanageable.length > 0) {
    return interaction.reply({
      components: [buildJailRoleHierarchyUI(interaction.client, `<@${target.id}>`, unmanageable)],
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

    /**
     * CONFIRM
     */
    if (i.customId === 'confirm_jail') {
      finished = true;
      collector.stop('confirmed');

      try {
        const rolesToRemove = member.roles.cache
          .filter((r: any) => r.id !== interaction.guild.id)
          .map((r: any) => r.id);

        await member.roles.remove(rolesToRemove);
        await member.roles.add(setup.role.id);

        /**
         * SEND UI IN JAIL CHANNEL
         */
        const jailChannel = interaction.guild.channels.cache.get(setup.channel.id);

        if (jailChannel) {
          await jailChannel.send({
            content: `<@${target.id}>`,
            components: [
              buildJailChannelUI(
                interaction.client,
                `<@${target.id}>`,
                `<@${interaction.user.id}>`,
                reason,
              ),
            ],
            flags: MessageFlags.IsComponentsV2,
          });
        }
      } catch (err) {
        console.error('Jail error:', err);
      }

      return i.update({
        components: [
          buildJailSuccessUI(
            interaction.client,
            `<@${target.id}>`,
            reason,
            `<@${interaction.user.id}>`,
          ),
        ],
      });
    }

    /**
     * CANCEL
     */
    if (i.customId === 'cancel_jail') {
      finished = true;
      collector.stop('cancelled');

      return i.update({
        components: [buildJailCancelledUI(interaction.client, `<@${target.id}>`)],
      });
    }
  });

  /**
   * TIMEOUT
   */
  collector.on('end', async (_: any, reasonEnd: any) => {
    if (!finished && reasonEnd === 'time') {
      await msg.edit({
        components: [buildJailTimeoutUI(interaction.client, `<@${target.id}>`)],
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

  /**
   * SETUP CHECK
   */
  const setup = getJailSetup(message.guild);
  if (!setup) {
    return message.reply({
      components: [buildJailNotSetupUI(message.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * ROLE CHECK
   */
  const unmanageable = getUnmanageableRoles(member, message.guild.members.me);
  if (unmanageable.length > 0) {
    return message.reply({
      components: [buildJailRoleHierarchyUI(message.client, `<@${target.id}>`, unmanageable)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * EXTRA OWNER
   */
  if (await isExtraOwner(message.guildId, target.id)) {
    return message.reply({
      components: [buildJailExtraOwnerUI(message.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * CONFIRM UI
   */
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
      collector.stop('confirmed');

      try {
        const rolesToRemove = member.roles.cache
          .filter((r: any) => r.id !== message.guild.id)
          .map((r: any) => r.id);

        await member.roles.remove(rolesToRemove);
        await member.roles.add(setup.role.id);

        /**
         * SEND UI IN JAIL CHANNEL
         */
        const jailChannel = message.guild.channels.cache.get(setup.channel.id);

        if (jailChannel) {
          await jailChannel.send({
            content: `<@${target.id}>`,
            components: [
              buildJailChannelUI(
                message.client,
                `<@${target.id}>`,
                `<@${message.author.id}>`,
                reason,
              ),
            ],
            flags: MessageFlags.IsComponentsV2,
          });
        }
      } catch (err) {
        console.error('Jail error:', err);
      }

      return i.update({
        components: [
          buildJailSuccessUI(message.client, `<@${target.id}>`, reason, `<@${message.author.id}>`),
        ],
      });
    }

    if (i.customId === 'cancel_jail') {
      finished = true;
      collector.stop('cancelled');

      return i.update({
        components: [buildJailCancelledUI(message.client, `<@${target.id}>`)],
      });
    }
  });

  collector.on('end', async (_: any, reasonEnd: any) => {
    if (!finished && reasonEnd === 'time') {
      await msg.edit({
        components: [buildJailTimeoutUI(message.client, `<@${target.id}>`)],
      });
    }
  });
}
