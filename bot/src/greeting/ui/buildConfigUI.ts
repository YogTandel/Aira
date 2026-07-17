import {
  ContainerBuilder,
  MessageFlags,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
} from 'discord.js';

import type { GreetingGuildSettings, GreetingKind } from '@/greeting/types';
import { icons } from '@/utils/icons';

function kindLabel(kind: GreetingKind) {
  return kind === 'welcome' ? 'Welcome' : 'Farewell';
}

export function buildGreetingConfigUI(settings: GreetingGuildSettings, kind: GreetingKind) {
  const config = kind === 'welcome' ? settings.welcome : settings.farewell;
  const lines = [
    `### ${kindLabel(kind)} configuration`,
    '',
    `**Status:** ${config.enabled ? `${icons.tick} Enabled` : `${icons.cross} Disabled`}`,
    `**Channel:** ${config.channelId ? `<#${config.channelId}>` : 'Not set'}`,
    `**Type:** ${config.type}`,
    `**Auto-delete:** ${config.autoDelete}s`,
  ];

  if (config.content) lines.push(`**Content:** ${config.content.slice(0, 120)}`);
  if (config.title) lines.push(`**Title:** ${config.title}`);
  if (config.description) lines.push(`**Description:** ${config.description.slice(0, 120)}`);
  if (config.color) lines.push(`**Color:** ${config.color}`);
  if (config.thumbnail) lines.push(`**Thumbnail:** ${config.thumbnail}`);
  if (config.image) lines.push(`**Image:** ${config.image}`);
  if (config.footer) lines.push(`**Footer:** ${config.footer}`);

  lines.push('', `> Variables: \`{user}\` \`{mention}\` \`{user_name}\` \`{server}\` \`{count}\` \`{server_icon}\` \`{avatar}\``);

  const container = new ContainerBuilder()
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(lines.join('\n')))
    .addSeparatorComponents(
      new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small).setDivider(true),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `${icons.info} Use the [dashboard](https://airahq.vercel.app/dashboard) for full editing, or \`/greet test\` / \`/farewell test\` to preview.`,
      ),
    );

  return { components: [container], flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral };
}
