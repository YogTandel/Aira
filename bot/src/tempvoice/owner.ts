import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { isFeatureEnabled } from '@/tempvoice/featureFlags';
import { getTempVoiceSettings } from '@/tempvoice/db/tempvoiceDb';
import {
  getMemberTempSession,
  memberCanClaim,
  memberOwnsSession,
} from '@/tempvoice/context';
import type { TvFeatureKey } from '@/tempvoice/types';
import type { GuildMember } from 'discord.js';

export type OwnerCheckResult =
  | { ok: true; channel: any; session: any }
  | { ok: false; reply: ReturnType<typeof buildSimpleReply> };

export async function requireOwnerSession(
  member: GuildMember,
  feature?: TvFeatureKey,
  allowClaimable = false,
): Promise<OwnerCheckResult> {
  const ctx = await getMemberTempSession(member);
  if (!ctx) {
    return {
      ok: false,
      reply: buildSimpleReply(
        `${icons.cross} You must be in a temporary voice channel to use this command.`,
        true,
      ),
    };
  }

  const owns = memberOwnsSession(member, ctx.session);
  const canClaim = allowClaimable && memberCanClaim(member, ctx.session);

  if (!owns && !canClaim) {
    return {
      ok: false,
      reply: buildSimpleReply(
        ctx.session.claimable
          ? `${icons.cross} You are not the owner. The owner left — use \`/tempvoice claim\`.`
          : `${icons.cross} Only the channel owner can use this command.`,
        true,
      ),
    };
  }

  if (feature) {
    const settings = await getTempVoiceSettings(member.guild.id);
    if (!isFeatureEnabled(settings.featureFlags, feature)) {
      return {
        ok: false,
        reply: buildSimpleReply(
          `${icons.cross} This feature is disabled on this server.`,
          true,
        ),
      };
    }
  }

  return { ok: true, channel: ctx.channel, session: ctx.session };
}

export async function requireTempSession(member: GuildMember): Promise<OwnerCheckResult> {
  const ctx = await getMemberTempSession(member);
  if (!ctx) {
    return {
      ok: false,
      reply: buildSimpleReply(
        `${icons.cross} You must be in a temporary voice channel.`,
        true,
      ),
    };
  }

  return { ok: true, channel: ctx.channel, session: ctx.session };
}
