import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildJailResetProgressUI(client: any, step: number, user: any) {
  const steps = [`> Deleting **Quarantine Role**...`, `> Deleting **jail channel**...`];

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [`**- Resetting Jail System**`, ``, steps[step - 1]].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(user.displayAvatarURL({ size: 512 }))),
  );
}
