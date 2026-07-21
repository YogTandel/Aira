import { AttachmentBuilder, ContainerBuilder, MediaGalleryBuilder, MediaGalleryItemBuilder, MessageFlags } from 'discord.js';

import { buildProfileHelpUI } from '@/commands/profile/ui/HelpUI';
import { buildBirthdayModal } from '@/profile/handlers/modals';
import { getProfile, setAge, setDescription, setGender, setPronoun } from '@/profile/db';
import { formatBirthday, PRONOUN_LABELS } from '@/profile/ui/buildProfileUI';
import { renderProfileCard } from '@/profile/renderProfileCard';
import { getBalance } from '@/economy/db';
import { getUserRank } from '@/rank/db';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { getBotAvatar } from '@/utils/getBotProfile';
import { getGuildPrefix } from '@/utils/getGuildPrefix';
import { icons } from '@/utils/icons';

const PROFILE_CARD_FILENAME = 'profile-card.png';

/** Plain-text labels for canvas rendering (no glyphs the default font can't render). */
const CARD_GENDER_LABELS: Record<string, string> = {
  female: 'Female',
  male: 'Male',
  'non-binary': 'Non-binary',
};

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

async function buildProfileCardPayload(guildId: string, target: any) {
  const [profile, rank, balance] = await Promise.all([
    getProfile(guildId, target.id),
    getUserRank(guildId, target.id).catch(() => null),
    getBalance(guildId, target.id).catch(() => null),
  ]);

  const buffer = await renderProfileCard({
    username: target.username,
    displayName: target.globalName ?? target.username,
    avatarURL: target.displayAvatarURL({ extension: 'png', size: 256 }),
    age: profile?.age ?? null,
    gender: profile?.gender ? CARD_GENDER_LABELS[profile.gender] ?? profile.gender : null,
    pronoun: profile?.pronoun ? PRONOUN_LABELS[profile.pronoun] ?? profile.pronoun : null,
    birthday:
      profile?.birthdayDay && profile?.birthdayMonth
        ? formatBirthday(profile.birthdayDay, profile.birthdayMonth, profile.birthdayYear)
        : null,
    description: profile?.description ?? null,
    level: rank?.level ?? null,
    balance: balance ? balance.money + balance.bank : null,
  });

  const attachment = new AttachmentBuilder(buffer, { name: PROFILE_CARD_FILENAME });
  const container = new ContainerBuilder().addMediaGalleryComponents(
    new MediaGalleryBuilder().addItems(
      new MediaGalleryItemBuilder().setURL(`attachment://${PROFILE_CARD_FILENAME}`),
    ),
  );

  return {
    components: [container],
    files: [attachment],
    flags: MessageFlags.IsComponentsV2,
  };
}

export async function executeShow(interaction: any) {
  const target = interaction.options.getUser('user') ?? interaction.user;
  const payload = await buildProfileCardPayload(interaction.guildId, target);

  return interaction.reply(payload);
}

export async function executePrefixShow(message: any, _args: string[]) {
  const target = message.mentions.users.first() ?? message.author;
  const payload = await buildProfileCardPayload(message.guildId, target);

  return message.reply(payload);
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
