import {
  PermissionFlagsBits,
  SlashCommandBuilder,
} from 'discord.js';

import { sendGuildLog } from '@/logger/dispatch';
import {
  MAX_FLAG_AMOUNT,
  isPunishPubPunishment,
  type PunishPubPunishment,
} from '@/security/punishPub/constants';
import {
  clearGuildPunishPubFlags,
  disablePunishPub,
  enablePunishPub,
} from '@/security/punishPub/settings';
import { buildPrefixMentionReply, buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

// Merged into `/security punishpub` — keep bare prefix `punishpub`, skip its own slash slot.
export const skipSlashDeploy = true;

export const data = new SlashCommandBuilder()
  .setName('punishpub')
  .setDescription('Punish members who send too many advertisement / invite links')
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
  .addStringOption((opt) =>
    opt
      .setName('status')
      .setDescription('Enable or disable PunishPub')
      .setRequired(true)
      .addChoices({ name: 'ON', value: 'on' }, { name: 'OFF', value: 'off' }),
  )
  .addNumberOption((opt) =>
    opt
      .setName('amount')
      .setDescription('Max advertisement flags before punishment (required when enabling)')
      .setRequired(false)
      .setMinValue(1)
      .setMaxValue(MAX_FLAG_AMOUNT),
  )
  .addStringOption((opt) =>
    opt
      .setName('punishement')
      .setDescription('Punishment when the flag limit is reached (required when enabling)')
      .setRequired(false)
      .addChoices(
        { name: 'BAN', value: 'ban' },
        { name: 'KICK', value: 'kick' },
        { name: 'MUTE', value: 'mute' },
      ),
  );

function hasAdmin(member: { permissions?: { has: (p: bigint) => boolean } } | null | undefined) {
  return Boolean(member?.permissions?.has(PermissionFlagsBits.Administrator));
}

function validateEnable(
  amount: number | null,
  punishment: string | null,
): { ok: true; amount: number; punishment: PunishPubPunishment } | { ok: false; error: string } {
  if (amount == null) {
    return {
      ok: false,
      error: `${icons.cross} Provide an \`amount\` (max flags) when enabling PunishPub.`,
    };
  }
  if (amount > MAX_FLAG_AMOUNT) {
    return { ok: false, error: `${icons.cross} The amount is too high! Max is **${MAX_FLAG_AMOUNT}**.` };
  }
  if (amount < 0) {
    return { ok: false, error: `${icons.cross} You can't use a negative number.` };
  }
  if (amount === 0) {
    return { ok: false, error: `${icons.cross} The number **0** is not allowed.` };
  }
  if (!isPunishPubPunishment(punishment)) {
    return {
      ok: false,
      error: `${icons.cross} Choose a punishment: \`BAN\`, \`KICK\`, or \`MUTE\`.`,
    };
  }
  return { ok: true, amount, punishment };
}

async function enableFlow(guildId: string, userId: string, amount: number, punishment: PunishPubPunishment) {
  await enablePunishPub(guildId, amount, punishment);
  return (
    `${icons.tick} PunishPub **enabled** — max **${amount}** flag(s), punishment: **${punishment.toUpperCase()}**.\n` +
    `<@${userId}>`
  );
}

async function disableFlow(guildId: string, userId: string) {
  await disablePunishPub(guildId);
  await clearGuildPunishPubFlags(guildId);
  return `${icons.tick} PunishPub has been **disabled**.\n<@${userId}>`;
}

export async function execute(interaction: any) {
  if (!interaction.guild) {
    return interaction.reply(buildSimpleReply(`${icons.cross} This command only works in a server.`, true));
  }

  if (!hasAdmin(interaction.member)) {
    return interaction.reply(
      buildSimpleReply(
        `${icons.cross} Only members with the **Administrator** permission can use this command.`,
        true,
      ),
    );
  }

  const status = interaction.options.getString('status', true).toLowerCase();
  const amount = interaction.options.getNumber('amount');
  const punishmentRaw = interaction.options.getString('punishement');

  if (status === 'on') {
    const check = validateEnable(amount, punishmentRaw);
    if (!check.ok) return interaction.reply(buildSimpleReply(check.error, true));

    const content = await enableFlow(
      interaction.guild.id,
      interaction.user.id,
      check.amount,
      check.punishment,
    );

    await sendGuildLog(interaction.guild, 'moderation', 'PunishPub Enabled', [
      `**Moderator:** <@${interaction.user.id}>`,
      `**Max flags:** \`${check.amount}\``,
      `**Punishment:** \`${check.punishment}\``,
    ]).catch(() => {});

    return interaction.reply({
      ...buildSimpleReply(content, false),
      allowedMentions: { users: [interaction.user.id] },
    });
  }

  const content = await disableFlow(interaction.guild.id, interaction.user.id);
  await sendGuildLog(interaction.guild, 'moderation', 'PunishPub Disabled', [
    `**Moderator:** <@${interaction.user.id}>`,
  ]).catch(() => {});

  return interaction.reply({
    ...buildSimpleReply(content, false),
    allowedMentions: { users: [interaction.user.id] },
  });
}

export async function executePrefix(message: any, args: string[]) {
  if (!message.guild) {
    return message.reply(
      buildPrefixMentionReply(message.author, `${icons.cross} This command only works in a server.`),
    );
  }

  if (!hasAdmin(message.member)) {
    return message.reply(
      buildPrefixMentionReply(
        message.author,
        `${icons.cross} Only members with the **Administrator** permission can use this command.`,
      ),
    );
  }

  const status = args[0]?.toLowerCase();
  if (!status || !['on', 'off', 'true', 'false', 'enable', 'disable'].includes(status)) {
    return message.reply(
      buildPrefixMentionReply(
        message.author,
        `${icons.cross} Usage: \`punishpub <on|off> [amount] [ban|kick|mute]\``,
      ),
    );
  }

  const enabling = ['on', 'true', 'enable'].includes(status);

  if (enabling) {
    const amount = args[1] != null ? Number(args[1]) : null;
    const punishmentRaw = args[2]?.toLowerCase() ?? null;
    const check = validateEnable(Number.isFinite(amount) ? amount : null, punishmentRaw);
    if (!check.ok) {
      return message.reply(buildPrefixMentionReply(message.author, check.error));
    }

    const content = await enableFlow(message.guild.id, message.author.id, check.amount, check.punishment);
    await sendGuildLog(message.guild, 'moderation', 'PunishPub Enabled', [
      `**Moderator:** <@${message.author.id}>`,
      `**Max flags:** \`${check.amount}\``,
      `**Punishment:** \`${check.punishment}\``,
    ]).catch(() => {});

    return message.reply(buildPrefixMentionReply(message.author, content));
  }

  const content = await disableFlow(message.guild.id, message.author.id);
  await sendGuildLog(message.guild, 'moderation', 'PunishPub Disabled', [
    `**Moderator:** <@${message.author.id}>`,
  ]).catch(() => {});

  return message.reply(buildPrefixMentionReply(message.author, content));
}
