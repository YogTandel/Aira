import { MessageFlags } from 'discord.js';

import { buildProfileHelpUI } from '@/commands/profile/ui/HelpUI';
import { buildBirthdayModal } from '@/profile/handlers/modals';
import { getProfile, setAge, setDescription, setGender, setPronoun } from '@/profile/db';
import { buildProfileUI } from '@/profile/ui/buildProfileUI';
import { getBalance } from '@/economy/db';
import { getUserRank } from '@/rank/db';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { getBotAvatar } from '@/utils/getBotProfile';
import { getGuildPrefix } from '@/utils/getGuildPrefix';
import { icons } from '@/utils/icons';

export async function executeHelp(interaction: any) {
  const prefix = await getGuildPrefix(interaction.guildId);
  const avatar = getBotAvatar(interaction.client, undefined, interaction.guild);

  return interaction.reply({
    components: [buildProfileHelpUI(prefix, avatar)],
    flags: MessageFlags.IsComponentsV2,
  });
}

export async function executePrefixHelp(message: any) {
  const prefix = await getGuildPrefix(message.guildId);
  const avatar = getBotAvatar(message.client, undefined, message.guild);

  return message.reply({
    components: [buildProfileHelpUI(prefix, avatar)],
    flags: MessageFlags.IsComponentsV2,
  });
}

async function loadProfileUI(guildId: string, target: any) {
  const [profile, rank, balance] = await Promise.all([
    getProfile(guildId, target.id),
    getUserRank(guildId, target.id).catch(() => null),
    getBalance(guildId, target.id).catch(() => null),
  ]);

  return buildProfileUI(
    target,
    profile,
    rank ? { level: rank.level, xp: rank.xp, xpTotal: rank.xpTotal } : null,
    balance ? { money: balance.money, bank: balance.bank } : null,
  );
}

export async function executeShow(interaction: any) {
  const target = interaction.options.getUser('user') ?? interaction.user;
  const ui = await loadProfileUI(interaction.guildId, target);

  return interaction.reply({ components: [ui], flags: MessageFlags.IsComponentsV2 });
}

export async function executePrefixShow(message: any, _args: string[]) {
  const target = message.mentions.users.first() ?? message.author;
  const ui = await loadProfileUI(message.guildId, target);

  return message.reply({ components: [ui], flags: MessageFlags.IsComponentsV2 });
}

export async function executeSetAge(interaction: any) {
  const age = interaction.options.getInteger('age', true);
  await setAge(interaction.guildId, interaction.user.id, age);

  return interaction.reply(buildSimpleReply(`${icons.tick} Your age has been set to **${age}**.`, true));
}

export async function executeSetDescription(interaction: any) {
  const description = interaction.options.getString('description', true);
  await setDescription(interaction.guildId, interaction.user.id, description);

  return interaction.reply(buildSimpleReply(`${icons.tick} Your bio has been updated.`, true));
}

export async function executeSetGender(interaction: any) {
  const gender = interaction.options.getString('gender', true);
  await setGender(interaction.guildId, interaction.user.id, gender);

  return interaction.reply(buildSimpleReply(`${icons.tick} Your gender has been updated.`, true));
}

export async function executeSetPronoun(interaction: any) {
  const pronoun = interaction.options.getString('pronoun', true);
  await setPronoun(interaction.guildId, interaction.user.id, pronoun);

  return interaction.reply(buildSimpleReply(`${icons.tick} Your pronouns have been updated.`, true));
}

export async function executeSetBirthday(interaction: any) {
  return interaction.showModal(buildBirthdayModal());
}
