import {
  ContainerBuilder,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';
import { icons } from '@/utils/icons';

function buildRoleHelpUI(title: string, lines: string[], prefix: string, avatar: string) {
  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`${icons.role} **${title}**`),
          new TextDisplayBuilder().setContent(lines.join('\n')),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    );
}

export function buildRolereactionHelpUI(prefix: string, avatar: string) {
  const p = prefix || '/';
  return buildRoleHelpUI(
    'Reaction Role Commands',
    [
      `Map emoji reactions on a message to roles.`,
      ``,
      `> \`${p}rolereaction add message_id emoji @role\` — Add mapping`,
      `> \`${p}rolereaction remove message_id emoji\` — Remove mapping`,
      `> \`${p}rolereaction help\` — Show this help`,
      ``,
      `**Permissions:** Administrator · Bot needs Manage Roles`,
      `**Alias:** \`rolereact\``,
    ],
    p,
    avatar,
  );
}

export function buildRolebuttonHelpUI(prefix: string, avatar: string) {
  const p = prefix || '/';
  return buildRoleHelpUI(
    'Role Button Commands',
    [
      `Add emoji buttons on bot messages to toggle roles.`,
      ``,
      `> \`${p}rolebutton add message_id emoji @role\` — Add button`,
      `> \`${p}rolebutton remove message_id emoji\` — Remove button`,
      `> \`${p}rolebutton help\` — Show this help`,
      ``,
      `Message must be sent by the bot.`,
      `**Permissions:** Administrator`,
      `**Alias:** \`btnreact\``,
    ],
    p,
    avatar,
  );
}

export function buildRoleselectHelpUI(prefix: string, avatar: string) {
  const p = prefix || '/';
  return buildRoleHelpUI(
    'Role Select Commands',
    [
      `Attach a role select menu to a bot message.`,
      ``,
      `> \`${p}roleselect add message_id @role label\` — Add option`,
      `> \`${p}roleselect remove message_id @role\` — Remove option`,
      `> \`${p}roleselect save message_id\` — Apply select menu to message`,
      `> \`${p}roleselect help\` — Show this help`,
      ``,
      `**Permissions:** Administrator`,
      `**Alias:** \`selectreact\``,
    ],
    p,
    avatar,
  );
}
