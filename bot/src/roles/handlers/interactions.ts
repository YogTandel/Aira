import type { ButtonInteraction, StringSelectMenuInteraction } from 'discord.js';
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
} from 'discord.js';

import { findReactionRole, getRoleSelectOptions } from '@/roles/db';
import { toggleMemberRole } from '@/roles/toggle';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

export const ROLE_BUTTON_PREFIX = 'role_button:';
export const ROLE_SELECT_PREFIX = 'role_select:';

export async function handleRoleButtonInteraction(
  interaction: ButtonInteraction,
): Promise<boolean> {
  if (!interaction.customId.startsWith(ROLE_BUTTON_PREFIX)) return false;

  const emojiKey = interaction.customId.slice(ROLE_BUTTON_PREFIX.length);
  const mapping = await findReactionRole(interaction.message.id, emojiKey, 'button');
  if (!mapping?.enabled) {
    await interaction.reply(buildSimpleReply(`${icons.cross} Role button not configured.`, true));
    return true;
  }

  const member = interaction.member;
  if (!member || typeof member.roles === 'undefined') return true;

  const result = await toggleMemberRole(member as any, mapping.roleId);
  if (!result.ok) {
    await interaction.reply(buildSimpleReply(`${icons.cross} ${result.reason}`, true));
    return true;
  }

  await interaction.reply(
    buildSimpleReply(
      result.added ? `${icons.tick} Role added.` : `${icons.tick} Role removed.`,
      true,
    ),
  );
  return true;
}

export async function handleRoleSelectInteraction(
  interaction: StringSelectMenuInteraction,
): Promise<boolean> {
  if (!interaction.customId.startsWith(ROLE_SELECT_PREFIX)) return false;

  const messageId = interaction.customId.slice(ROLE_SELECT_PREFIX.length);
  const options = await getRoleSelectOptions(messageId);
  const selected = interaction.values[0];
  const option = options.find((o) => o.roleId === selected);

  if (!option) {
    await interaction.reply(buildSimpleReply(`${icons.cross} Invalid role selection.`, true));
    return true;
  }

  const member = interaction.member;
  if (!member || typeof member.roles === 'undefined') return true;

  const result = await toggleMemberRole(member as any, option.roleId);
  if (!result.ok) {
    await interaction.reply(buildSimpleReply(`${icons.cross} ${result.reason}`, true));
    return true;
  }

  await interaction.reply(
    buildSimpleReply(
      result.added ? `${icons.tick} Role added.` : `${icons.tick} Role removed.`,
      true,
    ),
  );
  return true;
}

export async function rebuildRoleSelectMenu(messageId: string) {
  const options = await getRoleSelectOptions(messageId);
  if (!options.length) return null;

  const placeholder = options[0]?.placeholder ?? 'Select roles…';

  const menu = new StringSelectMenuBuilder()
    .setCustomId(`${ROLE_SELECT_PREFIX}${messageId}`)
    .setPlaceholder(placeholder)
    .setMinValues(1)
    .setMaxValues(1)
    .addOptions(
      options.slice(0, 25).map((o) => ({
        label: o.label.slice(0, 100),
        value: o.roleId,
        description: o.description?.slice(0, 100),
        emoji: o.emoji ? { name: o.emoji } : undefined,
      })),
    );

  return new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu);
}

export function buildRoleButton(customIdSuffix: string, emoji: string, label?: string) {
  return new ButtonBuilder()
    .setCustomId(`${ROLE_BUTTON_PREFIX}${customIdSuffix}`)
    .setEmoji(emoji)
    .setLabel(label?.slice(0, 80) ?? 'Role')
    .setStyle(ButtonStyle.Secondary);
}
