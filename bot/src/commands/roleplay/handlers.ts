import {
  ActionRowBuilder,
  ButtonBuilder,
  ContainerBuilder,
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
  MessageFlags,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  type User,
} from 'discord.js';

import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { funTitle, funV2Reply } from '@/commands/fun/ui/funV2';
import { getRandomGif } from '@/commands/fun/utils/gifHelper';
import { getNekoGif, hasNekoEndpoint } from '@/commands/roleplay/utils/nekoHelper';
import {
  ROLEPLAY_ACTIONS,
  type RoleplayActionKey,
} from '@/commands/roleplay/roleplayActions';

async function fetchRoleplayGif(action: RoleplayActionKey): Promise<string | null> {
  const config = ROLEPLAY_ACTIONS[action];

  if (config.nekoAction && hasNekoEndpoint(config.nekoAction)) {
    const neko = await getNekoGif(config.nekoAction);
    if (neko) return neko;
  }

  return getRandomGif(config.giphySearch);
}

export async function buildRoleplayResponse(
  action: RoleplayActionKey,
  actor: User,
  target?: User,
  includeButton = true,
) {
  const config = ROLEPLAY_ACTIONS[action];
  const gifUrl = await fetchRoleplayGif(action);

  const container = new ContainerBuilder()
    .addTextDisplayComponents(funTitle(config.title))
    .addSeparatorComponents(
      new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small).setDivider(true),
    );

  if (gifUrl) {
    container.addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(gifUrl)),
    );
  }

  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(config.message(actor, target)),
  );

  container.addSeparatorComponents(
    new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small).setDivider(true),
  );

  if (includeButton && config.needsTarget && target && config.buttonLabel && config.buttonStyle) {
    const button = new ButtonBuilder()
      .setCustomId(`${action}_back_${actor.id}_${target.id}`)
      .setLabel(config.buttonLabel)
      .setStyle(config.buttonStyle);

    container.addActionRowComponents(new ActionRowBuilder<ButtonBuilder>().addComponents(button));
  }

  return funV2Reply(container);
}

export function resolveUserFromPrefix(message: any, args: string[]) {
  return message.mentions.users.first() ?? null;
}

export function missingUserReply(message: any) {
  return message.reply(buildSimpleReply(`${icons.cross} Mention a user.`, false));
}

export async function runRoleplay(
  source: any,
  action: RoleplayActionKey,
  isSlash: boolean,
  target?: User | null,
) {
  const config = ROLEPLAY_ACTIONS[action];
  const actor = isSlash ? source.user : source.author;

  if (config.needsTarget && !target) {
    return missingUserReply(source);
  }

  if (isSlash) await source.deferReply({ flags: MessageFlags.IsComponentsV2 });

  const payload = await buildRoleplayResponse(action, actor, target ?? undefined, true);
  return isSlash ? source.editReply(payload) : source.reply(payload);
}

export function isRoleplayAction(value: string): value is RoleplayActionKey {
  return Object.prototype.hasOwnProperty.call(ROLEPLAY_ACTIONS, value);
}
