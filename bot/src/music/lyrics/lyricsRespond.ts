import { MessageFlags } from 'discord.js';

import { isUnknownInteractionError } from '@/music/slashRespond';

/** True when this came from a button/select that may already be acknowledged. */
export function isMessageComponentInteraction(interaction: any) {
  if (typeof interaction?.isMessageComponent === 'function') {
    return Boolean(interaction.isMessageComponent());
  }
  return Boolean(interaction?.customId);
}

/**
 * Prepare an interaction for lyrics output.
 * - Slash: deferReply, then editReply
 * - Component already deferUpdate'd: followUp (don't touch the panel message)
 */
export async function beginLyricsResponse(interaction: any) {
  const component = isMessageComponentInteraction(interaction);
  const alreadyAcked = Boolean(interaction.deferred || interaction.replied);

  if (!alreadyAcked) {
    try {
      await interaction.deferReply();
    } catch (err) {
      if (!isUnknownInteractionError(err)) throw err;
    }
  }

  let message: any = null;

  async function send(payload: any) {
    if (message?.edit) {
      return message.edit(payload);
    }

    // After deferUpdate on a select/button, editReply would overwrite the music panel.
    if (component && alreadyAcked) {
      message = await interaction.followUp(payload);
      return message;
    }

    message = await interaction.editReply(payload);
    return message;
  }

  async function sendError(payload: any) {
    try {
      if (component && alreadyAcked) {
        return interaction.followUp(payload);
      }
      if (interaction.deferred || interaction.replied) {
        return interaction.editReply(payload);
      }
      return interaction.reply(payload);
    } catch {
      return null;
    }
  }

  return { send, sendError, getMessage: () => message };
}

/** Ensure flags on classic-style payloads when following up ephemerally isn't needed. */
export function withPublicFlags(payload: any) {
  if (payload?.flags != null) return payload;
  if (payload?.components) {
    return { ...payload, flags: payload.flags ?? MessageFlags.IsComponentsV2 };
  }
  return payload;
}
