import {
  ContainerBuilder,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} from 'discord.js';
import { icons } from '@/utils/icons';

const ROLES_PER_PAGE = 10;

/**
 * Build the paginated role list container.
 */
export function buildRoleListUI(
  client: any,
  guild: any,
  roles: any[],
  page: number,
  sessionId: string,
  disabled = false,
) {
  const totalRoles = guild.roles.cache.filter((r: any) => r.id !== guild.id).size;
  const totalPages = Math.max(1, Math.ceil(totalRoles / ROLES_PER_PAGE));
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  // Get the highest role (exclude @everyone)
  const sorted = [...guild.roles.cache.filter((r: any) => r.id !== guild.id).values()].sort(
    (a: any, b: any) => b.position - a.position,
  );
  const highestRole = sorted[0];

  // Slice for current page
  const start = page * ROLES_PER_PAGE;
  const pageRoles = sorted.slice(start, start + ROLES_PER_PAGE);

  // Build role lines
  const roleLines: string[] = [`- **Server Roles** — Page \`${page + 1}/${totalPages}\``, ``];

  for (const role of pageRoles) {
    const index = start + pageRoles.indexOf(role) + 1;
    const num = index.toString().padStart(2, '0');
    const members = role.members?.size ?? 0;
    roleLines.push(
      `> \`${num}.\` ${role}`,
      `>       Members: \`${members}\` · Position: \`${role.position}\` · ID: \`${role.id}\``,
    );
  }

  roleLines.push(
    ``,
    `> **Total Roles:** \`${totalRoles}\``,
    `> **Highest:** ${highestRole ?? 'N/A'}`,
    ``,
    `-# Use role management commands to modify roles`,
  );

  // ── Navigation buttons ────────────────────────────────────────────────
  const isFirst = page === 0;
  const isLast = page >= totalPages - 1;

  // Use a simple hash of the sessionId for custom IDs
  const sid = sessionId;

  const firstBtn = new ButtonBuilder()
    .setCustomId(`rl_first_${sid}`)
    .setStyle(ButtonStyle.Primary)
    .setEmoji('⏪')
    .setDisabled(disabled || isFirst);

  const prevBtn = new ButtonBuilder()
    .setCustomId(`rl_prev_${sid}`)
    .setStyle(ButtonStyle.Secondary)
    .setEmoji(icons.back)
    .setDisabled(disabled || isFirst);

  const closeBtn = new ButtonBuilder()
    .setCustomId(`rl_close_${sid}`)
    .setStyle(ButtonStyle.Danger)
    .setEmoji(icons.cross)
    .setDisabled(disabled);

  const nextBtn = new ButtonBuilder()
    .setCustomId(`rl_next_${sid}`)
    .setStyle(ButtonStyle.Secondary)
    .setEmoji(icons.arrow)
    .setDisabled(disabled || isLast);

  const lastBtn = new ButtonBuilder()
    .setCustomId(`rl_last_${sid}`)
    .setStyle(ButtonStyle.Primary)
    .setEmoji('⏩')
    .setDisabled(disabled || isLast);

  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(roleLines.join('\n')))
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        firstBtn,
        prevBtn,
        closeBtn,
        nextBtn,
        lastBtn,
      ),
    );
}
