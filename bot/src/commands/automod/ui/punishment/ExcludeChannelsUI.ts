import {
  ContainerBuilder,
  SectionBuilder,
  TextDisplayBuilder,
} from 'discord.js';
import { icons } from '@/utils/icons';

export function buildExcludeChannelsSuccessUI(channelIds: string[], client: any) {
  const channelList = channelIds.length > 0 
    ? `<#${channelIds.join('> <#')}>`
    : 'No channels';

  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `**${icons.tick} Exempt Channels Updated**`,
              ``,
              `> Channels that are now excluded from AutoMod:`,
              `> ${channelList}`,
            ].join('\n'),
          ),
        ),
    );
}

export function buildExcludeChannelsErrorUI(client: any) {
  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `**${icons.cross} Failed to Update Exempt Channels**`,
              ``,
              `> An error occurred while updating the exempt channels.`,
              `> Please try again or contact support.`,
            ].join('\n'),
          ),
        ),
    );
}
