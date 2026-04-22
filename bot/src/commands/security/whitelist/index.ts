import {
  buildNoPermissionUI,
  buildNotImplementedUI,
} from '@/commands/security/antinuke/ui/PunishmentUI';
import { MessageFlags, SlashCommandBuilder } from 'discord.js';
import { buildWhitelistHelpUI } from '@/commands/security/whitelist/ui/HelpUI';
import { hasWhitelistAccess } from '@/commands/security/whitelist/utils/whitelistPermission';

/**
 * SLASH STRUCTURE
 */
export const data = new SlashCommandBuilder()
  .setName('whitelist')
  .setDescription('Manage whitelist system')
  .addSubcommand((sub) => sub.setName('help').setDescription('Show whitelist help'))
  .addSubcommand((sub) =>
    sub
      .setName('add')
      .setDescription('Add user/role to whitelist')
      .addUserOption((opt) => opt.setName('user').setDescription('User').setRequired(false))
      .addRoleOption((opt) => opt.setName('role').setDescription('Role').setRequired(false)),
  )
  .addSubcommand((sub) => sub.setName('remove').setDescription('Remove user/role from whitelist'))
  .addSubcommand((sub) => sub.setName('view').setDescription('View whitelist'))
  .addSubcommand((sub) => sub.setName('reset').setDescription('Reset whitelist'));

/**
 * PREFIX ALIASES
 */
export const aliases = ['wl', 'wld', 'unwl', 'wlreset'];

/**
 * SLASH EXECUTE
 */
export async function execute(interaction: any) {
  const sub = interaction.options.getSubcommand();

  /**
   * HELP (NO PERMISSION REQUIRED)
   */
  if (sub === 'help') {
    return interaction.reply({
      components: [buildWhitelistHelpUI(interaction.client, interaction.user)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * PERMISSION CHECK
   */
  const allowed = await hasWhitelistAccess(interaction);
  if (!allowed) {
    return interaction.reply({
      ...buildNoPermissionUI(interaction.user),
      flags: MessageFlags.Ephemeral,
    });
  }

  /**
   * ROUTING (PLACEHOLDER FOR NOW)
   */
  if (sub === 'add') return interaction.reply(buildNotImplementedUI(interaction.user));
  if (sub === 'remove') return interaction.reply(buildNotImplementedUI(interaction.user));
  if (sub === 'view') return interaction.reply(buildNotImplementedUI(interaction.user));
  if (sub === 'reset') return interaction.reply(buildNotImplementedUI(interaction.user));

  return interaction.reply({
    ...buildNotImplementedUI(interaction.user),
    flags: MessageFlags.Ephemeral,
  });
}

/**
 * PREFIX EXECUTE
 */
export async function executePrefix(message: any, args: string[]) {
  const sub = args.shift()?.toLowerCase();

  /**
   * DEFAULT → HELP
   */
  if (!sub || sub === 'help') {
    return message.reply({
      components: [buildWhitelistHelpUI(message.client, message.author)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * PERMISSION CHECK
   */
  const allowed = await hasWhitelistAccess(message);
  if (!allowed) {
    return message.reply(buildNoPermissionUI(message.author));
  }

  /**
   * ALIAS MAPPING
   */
  if (sub === 'wl') return message.reply(buildNotImplementedUI(message.author));
  if (sub === 'wld') return message.reply(buildNotImplementedUI(message.author));
  if (sub === 'unwl') return message.reply(buildNotImplementedUI(message.author));
  if (sub === 'wlreset') return message.reply(buildNotImplementedUI(message.author));

  /**
   * MAIN COMMANDS
   */
  if (sub === 'add') return message.reply(buildNotImplementedUI(message.author));
  if (sub === 'remove') return message.reply(buildNotImplementedUI(message.author));
  if (sub === 'view') return message.reply(buildNotImplementedUI(message.author));
  if (sub === 'reset') return message.reply(buildNotImplementedUI(message.author));

  return message.reply(buildNotImplementedUI(message.author));
}
