import {
  ContainerBuilder,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';
import { icons } from '@/utils/icons';

export function buildCounterHelpUI(prefix: string, avatar: string) {
  const p = prefix || '/';

  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`${icons.utility} **Counter Commands**`),
          new TextDisplayBuilder().setContent(
            [
              `Rename a voice channel with live server stats.`,
              ``,
              `> \`${p}counter enable #channel "Members: {MemberCount}"\``,
              `> \`${p}counter disable #channel\` — Remove counter from channel`,
              `> \`${p}counter disable all\` — Remove all counters in server`,
              `> \`${p}counter help\` — Show this help`,
              ``,
              `**Placeholders:** \`{MemberCount}\` \`{BotCount}\` \`{BoostCount}\` \`{RolesCount}\` \`{ChannelCount}\` \`{VoiceCount}\` \`{OnlineCount}\``,
              ``,
              `**Permissions:** Manage Channels · Bot needs Manage Channels`,
              `**Note:** \`/membercount\` shows a stats snapshot; \`/counter\` renames channels.`,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    );
}
