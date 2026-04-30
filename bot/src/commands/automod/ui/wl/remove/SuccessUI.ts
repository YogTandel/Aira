import { icons } from '@/utils/icons';
import { ContainerBuilder, TextDisplayBuilder } from 'discord.js';

export function buildWhitelistRemoveSuccessUI(client: any, guild: any, target: string) {
  return new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      [`**- ${icons.tick} Removed from Whitelist**`, ``, `> ${target} has been removed.`].join(
        '\n',
      ),
    ),
  );
}
