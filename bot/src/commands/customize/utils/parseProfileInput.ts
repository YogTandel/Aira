import type { Attachment } from 'discord.js';

export type CustomizeProfilePatch = {
  botName?: string | null;
  avatarUrl?: string | null;
  bannerUrl?: string | null;
};

export type CustomizeProfileData = {
  botName: string | null;
  avatarUrl: string | null;
  bannerUrl: string | null;
};

function resolveImageUrl(attachment: Attachment | null, url: string | null) {
  if (attachment?.url) return attachment.url;
  const trimmed = url?.trim();
  return trimmed || null;
}

export function parseSlashCustomizeInput(interaction: any): CustomizeProfilePatch {
  const patch: CustomizeProfilePatch = {};

  if (interaction.options.getString('name') !== null) {
    patch.botName = interaction.options.getString('name');
  }

  const avatarAttachment = interaction.options.getAttachment('avatar');
  const avatarUrl = interaction.options.getString('avatar_url');
  if (avatarAttachment || avatarUrl !== null) {
    patch.avatarUrl = resolveImageUrl(avatarAttachment, avatarUrl);
  }

  const bannerAttachment = interaction.options.getAttachment('banner');
  const bannerUrl = interaction.options.getString('banner_url');
  if (bannerAttachment || bannerUrl !== null) {
    patch.bannerUrl = resolveImageUrl(bannerAttachment, bannerUrl);
  }

  return patch;
}

export function parsePrefixCustomizeInput(args: string[]): CustomizeProfilePatch {
  const patch: CustomizeProfilePatch = {};
  const [name, avatarUrl, bannerUrl] = args;

  if (name?.trim()) patch.botName = name.trim();
  if (avatarUrl?.trim()) patch.avatarUrl = avatarUrl.trim();
  if (bannerUrl?.trim()) patch.bannerUrl = bannerUrl.trim();

  return patch;
}

export function mergeProfileData(
  existing: CustomizeProfileData | null | undefined,
  patch: CustomizeProfilePatch,
): CustomizeProfileData {
  return {
    botName: patch.botName !== undefined ? patch.botName : (existing?.botName ?? null),
    avatarUrl: patch.avatarUrl !== undefined ? patch.avatarUrl : (existing?.avatarUrl ?? null),
    bannerUrl: patch.bannerUrl !== undefined ? patch.bannerUrl : (existing?.bannerUrl ?? null),
  };
}

export function buildProfileApplyJob(
  client: any,
  guildId: string,
  patch: CustomizeProfilePatch,
  finalData: CustomizeProfileData,
) {
  const job: {
    client: any;
    guildId: string;
    name?: string | null;
    avatarUrl?: string | null;
    bannerUrl?: string | null;
  } = { client, guildId };

  if (patch.botName !== undefined) job.name = finalData.botName;
  if (patch.avatarUrl !== undefined) job.avatarUrl = finalData.avatarUrl;
  if (patch.bannerUrl !== undefined) job.bannerUrl = finalData.bannerUrl;

  return job;
}
