import { AttachmentBuilder } from 'discord.js';

export async function buildChannelTranscript(channel: any, ticket: { openerId: string; categoryName: string; openedAt: string }) {
  const lines: string[] = [
    `Ticket Transcript`,
    `Guild: ${channel.guild?.name ?? 'Unknown'} (${channel.guildId})`,
    `Channel: #${channel.name} (${channel.id})`,
    `Category: ${ticket.categoryName}`,
    `Opener: ${ticket.openerId}`,
    `Opened: ${ticket.openedAt}`,
    `Generated: ${new Date().toISOString()}`,
    `${'='.repeat(48)}`,
    '',
  ];

  let lastId: string | undefined;
  for (let i = 0; i < 20; i++) {
    const batch = await channel.messages.fetch({ limit: 100, before: lastId }).catch(() => null);
    if (!batch?.size) break;

    const sorted = [...batch.values()].sort(
      (a, b) => a.createdTimestamp - b.createdTimestamp,
    );

    for (const msg of sorted) {
      const time = new Date(msg.createdTimestamp).toISOString();
      const author = msg.author?.tag ?? 'Unknown';
      const content = msg.content || '[no text content]';
      lines.push(`[${time}] ${author}: ${content}`);
      if (msg.attachments.size) {
        for (const att of msg.attachments.values()) {
          lines.push(`  attachment: ${att.url}`);
        }
      }
    }

    lastId = sorted[0]?.id;
    if (batch.size < 100) break;
  }

  const text = lines.join('\n');
  const file = new AttachmentBuilder(Buffer.from(text, 'utf-8'), {
    name: `transcript-${channel.name}.txt`,
  });

  return file;
}
