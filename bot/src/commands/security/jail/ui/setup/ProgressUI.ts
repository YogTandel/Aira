import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildJailSetupProgressUI(client: any, step: number, user: any) {
  const steps = [
    `> Creating **Quarantine Role**...`,
    `> Creating **jail channel**...`,
    `> Configuring permissions (this may take a while)...`,
  ];

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [`**- Setting up Jail System**`, ``, steps[step - 1]].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(user.displayAvatarURL({ size: 512 }))),
  );
}
