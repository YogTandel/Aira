import {
  ContainerBuilder,
  MessageFlags,
  SlashCommandBuilder,
  TextDisplayBuilder,
} from 'discord.js';

import { icons } from '@/utils/icons';
import { logger } from '@/utils/logger';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { buildRoleInfoUI } from '@/commands/moderation/roleinfo/ui/RoleInfoUI';

/* ── COMMAND DATA ──────────────────────────────────────────────────────────── */

export const data = new SlashCommandBuilder()
  .setName('roleinfo')
  .setDescription('Display information about a role')
  .addRoleOption((opt) =>
    opt.setName('role').setDescription('The role to inspect').setRequired(true),
  );

/* ── SLASH EXECUTE ────────────────────────────────────────────────────────── */

export async function execute(interaction: any) {
  const guild = interaction.guild;
  const role = interaction.options.getRole('role');

  if (!role) {
    return interaction.reply(
      buildSimpleReply(`${icons.cross} Invalid role specified.`, true),
    );
  }

  return interaction.reply({
    components: [buildRoleInfoUI(interaction.client, guild, role)],
    flags: MessageFlags.IsComponentsV2,
  });
}

/* ── PREFIX EXECUTE ───────────────────────────────────────────────────────── */

export async function executePrefix(message: any, args: string[]) {
  const guild = message.guild;

  if (!args.length) {
    return message.reply({
      components: [
        new ContainerBuilder().addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`${icons.cross} Usage: \`roleinfo <role>\``),
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  // Resolve role from mention, ID, or name
  const roleInput = args.join(' ');
  let role: any = null;

  // Mention format <@&id>
  const mentionMatch = roleInput.match(/^<@&(\d+)>$/);
  if (mentionMatch) {
    role = guild.roles.cache.get(mentionMatch[1]) ?? null;
  } else if (/^\d{17,20}$/.test(roleInput)) {
    role = guild.roles.cache.get(roleInput) ?? null;
  } else {
    role =
      guild.roles.cache.find((r: any) => r.name.toLowerCase() === roleInput.toLowerCase()) ?? null;
  }

  if (!role) {
    return message.reply({
      components: [
        new ContainerBuilder().addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`${icons.cross} Could not find that role.`),
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  return message.reply({
    components: [buildRoleInfoUI(message.client, guild, role)],
    flags: MessageFlags.IsComponentsV2,
  });
}
