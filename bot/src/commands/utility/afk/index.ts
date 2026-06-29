import { MessageFlags, SlashCommandBuilder } from 'discord.js';

import { setAfk, getAfk } from '@/utils/afkCache';
import type { AfkEntry } from '@/utils/afkCache';
import {
  setPendingAfk,
  consumePendingAfk,
  deletePendingAfk,
  getPendingAfk,
} from '@/utils/pendingAfk';
import {
  buildAfkConfirmUI,
  buildAfkSetUI,
  buildAfkAlreadySetUI,
} from '@/commands/utility/afk/ui/AfkUI';

/* ── CONSTANTS ─────────────────────────────────────────────────────────────── */

const INACTIVITY_MS = 120_000; // 2 min

/* ── COMMAND DATA ──────────────────────────────────────────────────────────── */

export const data = new SlashCommandBuilder()
  .setName('afk')
  .setDescription('Set yourself as AFK (Away From Keyboard)')
  .addStringOption((option) =>
    option.setName('reason').setDescription('The reason you are AFK').setRequired(false),
  );

/* ── SLASH EXECUTE ────────────────────────────────────────────────────────── */

export async function execute(interaction: any) {
  const guild = interaction.guild;
  if (!guild) {
    return interaction.reply({
      content: 'This command can only be used in a server.',
      flags: MessageFlags.Ephemeral,
    });
  }

  // Check if already AFK
  if (getAfk(guild.id, interaction.user.id)) {
    return interaction.reply({
      components: [buildAfkAlreadySetUI(interaction.client, guild, interaction.user)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const reason = interaction.options.getString('reason') ?? undefined;

  // Store pending session in shared utility module
  setPendingAfk(guild.id, interaction.user.id, {
    guildId: guild.id,
    reason,
    userId: interaction.user.id,
  });

  await interaction.reply({
    components: [buildAfkConfirmUI(interaction.client, guild, interaction.user.id)],
    flags: MessageFlags.IsComponentsV2,
  });

  const msg = await interaction.fetchReply();

  // Timeout: disable buttons and clean up pending session
  setTimeout(async () => {
    if (getPendingAfk(guild.id, interaction.user.id)) {
      deletePendingAfk(guild.id, interaction.user.id);
      try {
        await msg.edit({
          components: [buildAfkConfirmUI(interaction.client, guild, interaction.user.id, true)],
        });
      } catch {
        // Message might have been deleted
      }
    }
  }, INACTIVITY_MS);
}

/* ── PREFIX EXECUTE ───────────────────────────────────────────────────────── */

export async function executePrefix(message: any, args: string[]) {
  const guild = message.guild;
  if (!guild) return;

  // Check if already AFK
  if (getAfk(guild.id, message.author.id)) {
    return message.reply({
      components: [buildAfkAlreadySetUI(message.client, guild, message.author)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const reason = args.length > 0 ? args.join(' ') : undefined;

  // Store pending session in shared utility module
  setPendingAfk(guild.id, message.author.id, {
    guildId: guild.id,
    reason,
    userId: message.author.id,
  });

  const msg = await message.reply({
    components: [buildAfkConfirmUI(message.client, guild, message.author.id)],
    flags: MessageFlags.IsComponentsV2,
  });

  // Timeout: disable buttons and clean up pending session
  setTimeout(async () => {
    if (getPendingAfk(guild.id, message.author.id)) {
      deletePendingAfk(guild.id, message.author.id);
      try {
        await msg.edit({
          components: [buildAfkConfirmUI(message.client, guild, message.author.id, true)],
        });
      } catch {
        // Message might have been deleted
      }
    }
  }, INACTIVITY_MS);
}

/* ── SCOPE CONFIRM HANDLER ────────────────────────────────────────────────── */

/**
 * Called by the interaction handler when a user clicks a scope button
 * on the AFK confirmation UI.
 */
export async function handleScopeConfirm(interaction: any, scope: 'server' | 'global') {
  // Derive guild ID safely
  const guildId = interaction.guildId ?? interaction.guild?.id;
  if (!guildId) {
    return interaction.reply({
      content: 'Could not determine server. Please try again.',
      flags: MessageFlags.Ephemeral,
    });
  }

  // Consume the pending session (get + delete atomically)
  const pending = consumePendingAfk(guildId, interaction.user.id);

  if (!pending) {
    return interaction.reply({
      content: 'This session has expired. Please run the command again.',
      flags: MessageFlags.Ephemeral,
    });
  }

  // Only the session owner may choose the scope (extra safety check)
  if (interaction.user.id !== pending.userId) {
    return interaction.reply({
      content: 'Only the command executor can choose the scope.',
      flags: MessageFlags.Ephemeral,
    });
  }

  const entry: AfkEntry = {
    userId: interaction.user.id,
    guildId: scope === 'global' ? 'global' : guildId,
    scope,
    reason: pending.reason,
    timestamp: Date.now(),
  };

  setAfk(entry);

  const container = buildAfkSetUI(
    interaction.client,
    interaction.guild,
    interaction.user,
    scope,
    pending.reason,
  );

  await interaction.update({ components: [container] });
}
