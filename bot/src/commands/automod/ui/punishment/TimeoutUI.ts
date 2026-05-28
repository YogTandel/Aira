import {
  ContainerBuilder,
  SectionBuilder,
  TextDisplayBuilder,
} from 'discord.js';
import { icons } from '@/utils/icons';

export function buildAutomodTimeoutUI(client: any, user: any) {
  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `**${icons.warn} Session Timed Out**`,
              ``,
              `> Your AutoMod session has been inactive for too long.`,
              `> Please run \`/automod punishment\` again to continue.`,
            ].join('\n'),
          ),
        ),
    );
}
