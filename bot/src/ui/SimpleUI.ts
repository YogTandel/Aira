import { ContainerBuilder, MessageFlags, TextDisplayBuilder } from 'discord.js';

/** Plain-text Components V2 container */
export function buildSimpleUI(content: string) {
  return new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(content),
  );
}

/** Prefix reply with a proper user mention (Components V2) */
export function buildPrefixMentionReply(user: { id: string }, content: string) {
  return {
    components: [buildSimpleUI(`<@${user.id}>\n${content}`)],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { users: [user.id] },
  };
}

/** Prefix error reply mentioning the user */
export function buildPrefixErrorReply(user: { id: string }, message: string) {
  return buildPrefixMentionReply(user, message);
}

/** Wrap a container as a full interaction/message payload */
export function wrapV2(container: ContainerBuilder, ephemeral = false) {
  return {
    components: [container],
    flags: ephemeral
      ? MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
      : MessageFlags.IsComponentsV2,
  };
}

/** One-liner for simple static replies */
export function buildSimpleReply(content: string, ephemeral = false) {
  return wrapV2(buildSimpleUI(content), ephemeral);
}
