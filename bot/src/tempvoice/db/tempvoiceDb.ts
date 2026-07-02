import { eq } from 'drizzle-orm';

import { db } from '@/db';
import { tempvoiceSessions, tempvoiceSettings } from '@/db/schema';
import { cacheDel, cacheDelMany, cacheGetJson, cacheSetJson } from '@/lib/cache';
import { defaultFeatureFlags, parseFeatureFlags } from '@/tempvoice/featureFlags';
import type {
  PrivacyMode,
  TempVoiceGuildSettings,
  TempVoiceSession,
} from '@/tempvoice/types';

const SETTINGS_TTL = 120;
const SESSION_TTL = 60;

function settingsCacheKey(guildId: string) {
  return `aira:tv:settings:${guildId}`;
}

function sessionCacheKey(channelId: string) {
  return `aira:tv:session:${channelId}`;
}

function parsePrivacy(value: string | null | undefined): PrivacyMode {
  if (value === 'locked' || value === 'hidden') return value;
  return 'public';
}

function parseStringArray(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function parseSettingsRow(
  row: typeof tempvoiceSettings.$inferSelect | undefined,
  guildId: string,
): TempVoiceGuildSettings {
  return {
    guildId,
    creatorChannelId: row?.creatorChannelId ?? null,
    categoryId: row?.categoryId ?? null,
    panelChannelId: row?.panelChannelId ?? null,
    nameTemplate: row?.nameTemplate ?? "{owner}'s Channel",
    defaultLimit: row?.defaultLimit ?? 0,
    defaultPrivacy: parsePrivacy(row?.defaultPrivacy),
    defaultBitrate: row?.defaultBitrate ?? 64000,
    position: row?.position === 'top' ? 'top' : 'bottom',
    interfaceEnabled: row?.interfaceEnabled !== false,
    greetingText: row?.greetingText ?? null,
    featureFlags: parseFeatureFlags(row?.featureFlags),
    logChannelId: row?.logChannelId ?? null,
    accessRoleIds: parseStringArray(row?.accessRoleIds),
    permissionSync:
      row?.permissionSync === 'creator' || row?.permissionSync === 'none'
        ? row.permissionSync
        : 'category',
    ownerPermissions: parseStringArray(row?.ownerPermissions),
    restoreSettings: Boolean(row?.restoreSettings),
    censorNames: Boolean(row?.censorNames),
    voiceRoleId: row?.voiceRoleId ?? null,
  };
}

function parseSessionRow(
  row: typeof tempvoiceSessions.$inferSelect,
): TempVoiceSession {
  return {
    channelId: row.channelId,
    guildId: row.guildId,
    ownerId: row.ownerId,
    privacy: parsePrivacy(row.privacy),
    userLimit: row.userLimit ?? 0,
    region: row.region ?? null,
    bitrate: row.bitrate ?? null,
    trustedUserIds: parseStringArray(row.trustedUserIds),
    blockedUserIds: parseStringArray(row.blockedUserIds),
    password: row.password ?? null,
    waitingRoomChannelId: row.waitingRoomChannelId ?? null,
    threadId: row.threadId ?? null,
    interfaceMessageId: row.interfaceMessageId ?? null,
    claimable: Boolean(row.claimable),
    createdAt: row.createdAt,
  };
}

function serializeSession(session: TempVoiceSession) {
  return {
    channelId: session.channelId,
    guildId: session.guildId,
    ownerId: session.ownerId,
    privacy: session.privacy,
    userLimit: session.userLimit,
    region: session.region,
    bitrate: session.bitrate,
    trustedUserIds: JSON.stringify(session.trustedUserIds),
    blockedUserIds: JSON.stringify(session.blockedUserIds),
    password: session.password,
    waitingRoomChannelId: session.waitingRoomChannelId,
    threadId: session.threadId,
    interfaceMessageId: session.interfaceMessageId,
    claimable: session.claimable,
    createdAt: session.createdAt,
  };
}

export async function invalidateTempVoiceSettingsCache(guildId: string) {
  await cacheDel(settingsCacheKey(guildId));
}

export async function invalidateTempVoiceSessionCache(channelId: string) {
  await cacheDel(sessionCacheKey(channelId));
}

export async function getTempVoiceSettings(
  guildId: string,
): Promise<TempVoiceGuildSettings> {
  const cacheKey = settingsCacheKey(guildId);
  const cached = await cacheGetJson<TempVoiceGuildSettings>(cacheKey);
  if (cached) return cached;

  const [row] = await db
    .select()
    .from(tempvoiceSettings)
    .where(eq(tempvoiceSettings.guildId, guildId));

  const settings = parseSettingsRow(row, guildId);
  await cacheSetJson(cacheKey, settings, SETTINGS_TTL);
  return settings;
}

export async function setTempVoiceSettings(
  guildId: string,
  updates: Partial<TempVoiceGuildSettings>,
) {
  const current = await getTempVoiceSettings(guildId);
  const merged: TempVoiceGuildSettings = {
    ...current,
    ...updates,
    featureFlags: updates.featureFlags ?? current.featureFlags,
    accessRoleIds: updates.accessRoleIds ?? current.accessRoleIds,
    ownerPermissions: updates.ownerPermissions ?? current.ownerPermissions,
  };

  const now = new Date().toISOString();

  await db
    .insert(tempvoiceSettings)
    .values({
      guildId,
      creatorChannelId: merged.creatorChannelId,
      categoryId: merged.categoryId,
      panelChannelId: merged.panelChannelId,
      nameTemplate: merged.nameTemplate,
      defaultLimit: merged.defaultLimit,
      defaultPrivacy: merged.defaultPrivacy,
      defaultBitrate: merged.defaultBitrate,
      position: merged.position,
      interfaceEnabled: merged.interfaceEnabled,
      greetingText: merged.greetingText,
      featureFlags: JSON.stringify(merged.featureFlags ?? defaultFeatureFlags()),
      logChannelId: merged.logChannelId,
      accessRoleIds: JSON.stringify(merged.accessRoleIds),
      permissionSync: merged.permissionSync,
      ownerPermissions: JSON.stringify(merged.ownerPermissions),
      restoreSettings: merged.restoreSettings,
      censorNames: merged.censorNames,
      voiceRoleId: merged.voiceRoleId,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: tempvoiceSettings.guildId,
      set: {
        creatorChannelId: merged.creatorChannelId,
        categoryId: merged.categoryId,
        panelChannelId: merged.panelChannelId,
        nameTemplate: merged.nameTemplate,
        defaultLimit: merged.defaultLimit,
        defaultPrivacy: merged.defaultPrivacy,
        defaultBitrate: merged.defaultBitrate,
        position: merged.position,
        interfaceEnabled: merged.interfaceEnabled,
        greetingText: merged.greetingText,
        featureFlags: JSON.stringify(merged.featureFlags),
        logChannelId: merged.logChannelId,
        accessRoleIds: JSON.stringify(merged.accessRoleIds),
        permissionSync: merged.permissionSync,
        ownerPermissions: JSON.stringify(merged.ownerPermissions),
        restoreSettings: merged.restoreSettings,
        censorNames: merged.censorNames,
        voiceRoleId: merged.voiceRoleId,
        updatedAt: now,
      },
    });

  await invalidateTempVoiceSettingsCache(guildId);
}

export async function getTempVoiceSession(
  channelId: string,
): Promise<TempVoiceSession | null> {
  const cacheKey = sessionCacheKey(channelId);
  const cached = await cacheGetJson<TempVoiceSession>(cacheKey);
  if (cached) return cached;

  const [row] = await db
    .select()
    .from(tempvoiceSessions)
    .where(eq(tempvoiceSessions.channelId, channelId));

  if (!row) return null;

  const session = parseSessionRow(row);
  await cacheSetJson(cacheKey, session, SESSION_TTL);
  return session;
}

export async function saveTempVoiceSession(session: TempVoiceSession) {
  const data = serializeSession(session);

  await db
    .insert(tempvoiceSessions)
    .values(data)
    .onConflictDoUpdate({
      target: tempvoiceSessions.channelId,
      set: {
        guildId: data.guildId,
        ownerId: data.ownerId,
        privacy: data.privacy,
        userLimit: data.userLimit,
        region: data.region,
        bitrate: data.bitrate,
        trustedUserIds: data.trustedUserIds,
        blockedUserIds: data.blockedUserIds,
        password: data.password,
        waitingRoomChannelId: data.waitingRoomChannelId,
        threadId: data.threadId,
        interfaceMessageId: data.interfaceMessageId,
        claimable: data.claimable,
      },
    });

  await cacheSetJson(sessionCacheKey(session.channelId), session, SESSION_TTL);
}

export async function deleteTempVoiceSession(channelId: string) {
  await db.delete(tempvoiceSessions).where(eq(tempvoiceSessions.channelId, channelId));
  await invalidateTempVoiceSessionCache(channelId);
}

export async function listGuildTempVoiceSessions(
  guildId: string,
): Promise<TempVoiceSession[]> {
  const rows = await db
    .select()
    .from(tempvoiceSessions)
    .where(eq(tempvoiceSessions.guildId, guildId));

  return rows.map(parseSessionRow);
}

export async function countGuildSessions(guildId: string): Promise<number> {
  const sessions = await listGuildTempVoiceSessions(guildId);
  return sessions.length;
}

export async function findSessionByOwner(
  guildId: string,
  ownerId: string,
): Promise<TempVoiceSession | null> {
  const sessions = await listGuildTempVoiceSessions(guildId);
  return sessions.find((s) => s.ownerId === ownerId) ?? null;
}

export async function invalidateAllSessionCachesForGuild(guildId: string) {
  const sessions = await listGuildTempVoiceSessions(guildId);
  await cacheDelMany(sessions.map((s) => sessionCacheKey(s.channelId)));
}
