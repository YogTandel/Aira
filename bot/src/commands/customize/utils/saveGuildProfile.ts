import { db } from '@/db';
import { eq } from 'drizzle-orm';

import { botProfiles } from '@/db/schema';
import { enqueueProfileUpdate } from '@/utils/profileQueue';
import {
  buildProfileApplyJob,
  mergeProfileData,
  type CustomizeProfilePatch,
} from '@/commands/customize/utils/parseProfileInput';

export async function saveGuildProfile(
  client: any,
  guildId: string,
  patch: CustomizeProfilePatch,
) {
  const [existing] = await db
    .select()
    .from(botProfiles)
    .where(eq(botProfiles.guildId, guildId))
    .limit(1);

  const finalData = mergeProfileData(existing, patch);
  const now = new Date().toISOString();

  await db
    .insert(botProfiles)
    .values({
      guildId,
      botName: finalData.botName,
      avatarUrl: finalData.avatarUrl,
      bannerUrl: finalData.bannerUrl,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: botProfiles.guildId,
      set: {
        botName: finalData.botName,
        avatarUrl: finalData.avatarUrl,
        bannerUrl: finalData.bannerUrl,
        updatedAt: now,
      },
    });

  const job = buildProfileApplyJob(client, guildId, patch, finalData);
  if (
    job.name !== undefined ||
    job.avatarUrl !== undefined ||
    job.bannerUrl !== undefined
  ) {
    enqueueProfileUpdate(job);
  }

  return finalData;
}
