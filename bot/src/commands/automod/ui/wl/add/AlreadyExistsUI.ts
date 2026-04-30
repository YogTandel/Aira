import { icons } from '@/utils/icons';
import { ContainerBuilder, TextDisplayBuilder } from 'discord.js';

export function buildWhitelistAlreadyExistsUI(client: any, guild: any, target: string) {
  return new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      [`**- ${icons.warn} Already Whitelisted**`, ``, `> ${target} is already in whitelist.`].join(
        '\n',
      ),
    ),
  );
}
