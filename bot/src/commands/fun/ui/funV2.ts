import {
  ContainerBuilder,
  MessageFlags,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
  type User,
} from 'discord.js';

export const FUN_V2_FLAGS = MessageFlags.IsComponentsV2;

export function funV2Reply(container: ContainerBuilder, ephemeral = false) {
  return {
    components: [container],
    flags: ephemeral ? FUN_V2_FLAGS | MessageFlags.Ephemeral : FUN_V2_FLAGS,
  };
}

export function funTitle(title: string) {
  return new TextDisplayBuilder().setContent(`### ${title}`);
}

export function userThumbnail(user: User, size = 128) {
  return new ThumbnailBuilder().setURL(user.displayAvatarURL({ size }));
}

export function userSection(user: User, ...lines: string[]) {
  return new SectionBuilder()
    .addTextDisplayComponents(...lines.map((line) => new TextDisplayBuilder().setContent(line)))
    .setThumbnailAccessory(userThumbnail(user));
}

export function simpleFunContainer(title: string, body: string) {
  return new ContainerBuilder()
    .addTextDisplayComponents(funTitle(title))
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(body));
}
