import { ContainerBuilder, TextDisplayBuilder } from 'discord.js';
import { icons } from '@/utils/icons';

export function buildAutomodResetCompletedUI(client: any, user: any, removedRules: string[]) {
  const rulesList =
    removedRules.length > 0
      ? removedRules.map((r) => `• ${r}`).join('\n')
      : '• No rules were removed';

  return new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      [
        `**- ${icons.tick} AutoMod Rules Reset**`,
        ``,
        `> Successfully removed ${removedRules.length} rule(s) from this server.`,
        ``,
        `> **Removed Rules:**`,
        rulesList,
      ].join('\n'),
    ),
  );
}
