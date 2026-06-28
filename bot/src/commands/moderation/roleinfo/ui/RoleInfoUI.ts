import {
  ContainerBuilder,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';
import { icons } from '@/utils/icons';

/**
 * Key permissions we display in the "Key Permissions" section.
 * These are the notable permissions a server admin typically cares about.
 */
const KEY_PERMISSIONS: { key: string; bitfield: bigint }[] = [
  { key: 'Administrator', bitfield: 0x8n },
  { key: 'Manage Server', bitfield: 0x20n },
  { key: 'Manage Roles', bitfield: 0x10000000n },
  { key: 'Manage Channels', bitfield: 0x10n },
  { key: 'Kick Members', bitfield: 0x2n },
  { key: 'Ban Members', bitfield: 0x4n },
  { key: 'Moderate Members', bitfield: 0x100000000000n },
  { key: 'Manage Messages', bitfield: 0x2000n },
  { key: 'Mention Everyone', bitfield: 0x20000n },
  { key: 'Manage Webhooks', bitfield: 0x20000000n },
  { key: 'Manage Events', bitfield: 0x1000000000000n },
  { key: 'Manage Threads', bitfield: 0x4000000000n },
  { key: 'Move Members', bitfield: 0x1000000n },
  { key: 'Mute Members', bitfield: 0x400000n },
  { key: 'Deafen Members', bitfield: 0x800000n },
];

/**
 * Build the role info UI container.
 */
export function buildRoleInfoUI(client: any, guild: any, role: any) {
  const icon =
    role.iconURL?.({ size: 1024 }) ||
    guild?.iconURL?.({ size: 1024 }) ||
    client.user.displayAvatarURL({ size: 1024 });

  const permissions = role.permissions;

  // ── Role Info Section ──────────────────────────────────────────────────
  const roleInfoLines: string[] = [
    `**Role Information**`,
    ``,
    `${icons.role} **Role Info**`,
    `> **Name:** ${role.name}`,
    `> **ID:** ${role.id}`,
    `> **Color:** ${role.hexColor}`,
    `> **Created:** <t:${Math.floor(role.createdTimestamp / 1000)}:R>`,
    `> **Position:** ${role.position}`,
    `> **Members:** ${role.members?.size ?? 0}`,
    `> **Mentionable:** ${role.mentionable ? icons.tick : icons.cross}`,
    `> **Hoisted:** ${role.hoist ? icons.tick : icons.cross}`,
    `> **Managed:** ${role.managed ? icons.tick : icons.cross}`,
  ];

  // ── Key Permissions Section ────────────────────────────────────────────
  const permLines: string[] = [];
  permLines.push(``);
  permLines.push(`${icons.lock} **Key Permissions**`);

  const enabledPerms = KEY_PERMISSIONS.filter((kp) => permissions.has(kp.bitfield));

  if (enabledPerms.length === 0) {
    permLines.push(`> No key permissions`);
  } else {
    for (const kp of enabledPerms) {
      permLines.push(`> ${icons.tick} ${kp.key}`);
    }
  }

  const allLines = [...roleInfoLines, ...permLines];

  return new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(allLines.join('\n')),
  );
}
