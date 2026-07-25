import { MessageFlags } from 'discord.js';

/** Flags for a Components V2 interaction reply (public). */
export const V2_REPLY_FLAGS = MessageFlags.IsComponentsV2;

/** Flags for an ephemeral Components V2 interaction reply. */
export const V2_EPHEMERAL_FLAGS = MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral;

/**
 * Defer a slash reply that will later be filled with Components V2.
 * Discord rejects V2 containers on editReply if the defer didn't set IsComponentsV2.
 */
export async function deferV2Reply(interaction: any, ephemeral = false) {
  await interaction.deferReply({
    flags: ephemeral ? V2_EPHEMERAL_FLAGS : V2_REPLY_FLAGS,
  });
}
