import { MessageFlags } from 'discord.js';

/**
 * Parse a Components V2 container and return:
 * - text: The plain text content
 * - actionRows: Any ActionRow (type 1) components found inside
 */
function parseContainer(container: any): { text: string; actionRows: any[] } {
  const json = container.toJSON?.() ?? container;
  const textParts: string[] = [];
  const actionRows: any[] = [];

  function walk(comp: any) {
    if (!comp) return;
    if (comp.type === 10) {
      // TextDisplay
      if (comp.content) textParts.push(comp.content);
    } else if (comp.type === 9) {
      // Section
      for (const c of comp.components ?? []) walk(c);
    } else if (comp.type === 17) {
      // Container
      for (const c of comp.components ?? []) walk(c);
    } else if (comp.type === 1) {
      // ActionRow — keep for traditional components
      actionRows.push(comp);
    }
  }

  walk(json);
  return { text: textParts.join('\n'), actionRows };
}

/**
 * Build a message payload for prefix replies from a Components V2 ContainerBuilder.
 * The Messages API (message.reply / msg.edit / channel.send) does NOT support
 * Container (type 17) components. This extracts text + optional action rows.
 */
export function buildPrefixPayload(container: any) {
  const { text, actionRows } = parseContainer(container);
  return {
    content: text,
    components: actionRows.length > 0 ? actionRows : undefined,
    allowedMentions: { parse: [] },
  };
}

/**
 * Reply to a prefix command with content extracted from a ContainerBuilder.
 */
export async function prefixReply(message: any, container: any) {
  return message.reply(buildPrefixPayload(container));
}

/**
 * Edit an existing message with content extracted from a ContainerBuilder.
 */
export async function prefixEdit(msg: any, container: any) {
  return msg.edit(buildPrefixPayload(container));
}

/**
 * Send a new message to a channel with content extracted from a ContainerBuilder.
 */
export async function prefixSend(channel: any, container: any) {
  return channel.send(buildPrefixPayload(container));
}

/**
 * Extract text from a ContainerBuilder as a plain string.
 */
export function containerToText(container: any): string {
  return parseContainer(container).text;
}
