import { MessageFlags } from 'discord.js';

import { logger } from '@/utils/logger';
import { buildErrorReply, buildErrorUI } from '@/commands/automod/ui/ErrorUI';
import { getJailSetup } from '@/commands/security/jail/utils/getJailSetup';
import { JailActionError } from '@/commands/security/jail/utils/performJail';
import { performUnjail } from '@/commands/security/jail/utils/performUnjail';
import { buildNotJailedUI } from '@/commands/security/jail/ui/remove/NotJailedUI';
import { buildJailNotSetupUI } from '@/commands/security/jail/ui/remove/NotSetupUI';
import { buildJailRemoveSuccessUI } from '@/commands/security/jail/ui/remove/SuccessUI';
import { buildUnjailInvalidUsageUI } from '@/commands/security/jail/ui/remove/InvalidUsageUI';
import { getGuildPrefix } from '@/utils/getGuildPrefix';

import { db } from '@/db';
import { eq, and } from 'drizzle-orm';
import { jailedUsers } from '@/db/schema';

function unjailErrorMessage(err: unknown) {
  if (err instanceof JailActionError) return err.message;
  if ((err as any)?.code === 50013) {
    return 'Missing permission to remove **Quarantine**. Move it under my highest role and try again.';
  }
  return 'Could not unjail that user. Check my role is above Quarantine and I have Manage Roles.';
}

export async function execute(interaction: any) {
  const target = interaction.options.getUser('user');
  const prefix = await getGuildPrefix(interaction.guildId);

  if (!target) {
    return interaction.reply({
      components: [buildUnjailInvalidUsageUI(interaction.user, prefix)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const guild = interaction.guild;
  const guildId = guild.id;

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

  const [jailData] = await db
    .select()
    .from(jailedUsers)
    .where(and(eq(jailedUsers.guildId, guildId), eq(jailedUsers.userId, target.id)));

  if (!jailData) {
    return interaction.reply({
      components: [buildNotJailedUI(interaction.client, `<@${target.id}>`)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  await interaction.deferReply({ flags: MessageFlags.IsComponentsV2 });

  try {
    await performUnjail(
      guild,
      member,
      interaction.user,
      setup,
      jailData.previousRoles ?? [],
      interaction.client,
    );

    return interaction.editReply({
      components: [
        buildJailRemoveSuccessUI(
          interaction.client,
          `<@${target.id}>`,
          `<@${interaction.user.id}>`,
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch (err) {
    logger.error('Unjail failed:', err);
    return interaction.editReply({
      components: [buildErrorUI('Unjail Failed', unjailErrorMessage(err))],
      flags: MessageFlags.IsComponentsV2,
    });
  }
}

export async function executePrefix(message: any) {
  const target = message.mentions.users.first();
  const prefix = await getGuildPrefix(message.guildId);

  if (!target) {
    return message.reply({
      components: [buildUnjailInvalidUsageUI(message.author, prefix)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const guild = message.guild;
  const guildId = guild.id;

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

  const [jailData] = await db
    .select()
    .from(jailedUsers)
    .where(and(eq(jailedUsers.guildId, guildId), eq(jailedUsers.userId, target.id)));

  if (!jailData) {
    return message.reply({
      components: [buildNotJailedUI(message.client, `<@${target.id}>`)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  try {
    await performUnjail(
      guild,
      member,
      message.author,
      setup,
      jailData.previousRoles ?? [],
      message.client,
    );

    return message.reply({
      components: [
        buildJailRemoveSuccessUI(message.client, `<@${target.id}>`, `<@${message.author.id}>`),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch (err) {
    logger.error('Unjail failed:', err);
    return message.reply({
      components: [buildErrorUI('Unjail Failed', unjailErrorMessage(err))],
      flags: MessageFlags.IsComponentsV2,
    });
  }
}
