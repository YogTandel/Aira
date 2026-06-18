import { ChannelType, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

/* ── HELPERS ─────────────────────────────────────────────────────────────── */
/**
 * Check if the user has the necessary permissions to move members.
 */
function canMoveMenebers(guild: any, member: any): boolean {
  const isOwner = member.id === guild.ownerId;
  const canMove = member.permissions.has(PermissionFlagsBits.MoveMembers);
  const isAdmin = member.permissions.has(PermissionFlagsBits.Administrator);
  return isOwner || isAdmin || canMove;
}

/* ── COMMAND DATA ────────────────────────────────────────────────────────── */
export const data = new SlashCommandBuilder()
  .setName('move')
  .setDescription('Move a member to another voice channel')
  .setDefaultMemberPermissions(PermissionFlagsBits.MoveMembers)
  .addUserOption((opt) =>
    opt.setName('user').setDescription('User you want to move').setRequired(true),
  )
  .addChannelOption((opt) =>
    opt
      .setName('channel')
      .setDescription('The channel you want to move the user to')
      .addChannelTypes(ChannelType.GuildVoice, ChannelType.GuildStageVoice)
      .setRequired(false),
  )
  .addUserOption((opt) =>
    opt
      .setName('target_user')
      .setDescription("Move user to this user's voice channel")
      .setRequired(false),
  )
  .addBooleanOption((opt) =>
    opt.setName('help').setDescription('Show help information').setRequired(false),
  );

/* ── SLASH EXECUTE ───────────────────────────────────────────────────────── */
export async function execute(interaction: any) {}

/* ── PREFIX EXECUTE ──────────────────────────────────────────────────────── */
export async function executePrefix(message: any, args: string[]) {}
