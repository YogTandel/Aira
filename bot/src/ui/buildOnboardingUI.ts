import {
  ButtonStyle,
  ButtonBuilder,
  SectionBuilder,
  ContainerBuilder,
  ThumbnailBuilder,
  ActionRowBuilder,
  SeparatorBuilder,
  TextDisplayBuilder,
  MediaGalleryBuilder,
  SeparatorSpacingSize,
  StringSelectMenuBuilder,
} from 'discord.js';

export function buildOnboardingUI(client: any, guild: any, prefix: string, disabled = false) {
  const container = new ContainerBuilder()
    .addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems({
        media: {
          url: 'https://cdn.discordapp.com/attachments/1488794509600096357/1494260585271922738/e1a7c5s8c3g7l1c9c7n1y1v8v9.png?ex=69e1f61d&is=69e0a49d&hm=b4d59d20a44c0c71f9486abfa1d495971056f46f674096e87dafc6cbdd6461e2',
        },
      }),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `### Thanks for adding ${client.user.username}! Let’s get you set up:`,
      ),
    )
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`## ⚡ Quick Setup`),
          new TextDisplayBuilder().setContent(`-# Manage all settings, plugins, and permissions.`),
        )
        .setButtonAccessory(
          new ButtonBuilder()
            .setDisabled(true)
            .setLabel('Comming Soon: Dashboard ')
            .setStyle(ButtonStyle.Link)
            .setURL(`https://your-dashboard.com`),
        ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`## 📖 Commands List`),
          new TextDisplayBuilder().setContent(`-# Explore everything the bot can do.`),
        )
        .setButtonAccessory(
          new ButtonBuilder()
            .setLabel('View Commands')
            .setStyle(ButtonStyle.Link)
            .setURL('https://your-site.com/commands'),
        ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`## 🌐 Language & Prefix`),
      new TextDisplayBuilder().setContent(
        `-# Customize how bot responds in your server.\nCurrent: \`${prefix}\``,
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId('change-language')
          .setPlaceholder('Available languages')
          .setDisabled(disabled)
          .addOptions([
            { label: 'English', value: 'en', emoji: '🇺🇸' },
            { label: 'Français', value: 'fr', emoji: '🇫🇷' },
          ]),
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId('change-prefix')
          .setPlaceholder('Select a prefix…')
          .setDisabled(disabled)
          .addOptions([
            { label: '!', value: '!' },
            { label: '?', value: '?' },
            { label: '.', value: '.' },
            { label: '+', value: '+' },
            { label: '-', value: '-' },
          ]),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `❓ **Support**: Need help? [Join Support](https://discord.gg/DgVYYukE83)`,
      ),
    );

  const outsideRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setDisabled(true)
      .setLabel('Comming Soon: Dashboard')
      .setStyle(ButtonStyle.Link)
      .setURL(`https://your-dashboard.com/login?guild=${guild.id}`),
  );

  return [container, outsideRow];
}

export function buildDMUI(client: any, guild: any, prefix: string) {
  const container = new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            `### - Hey **${guild.name}**!\n` +
              `> My prefix here is \`${prefix}\`\n` +
              `> Server ID: \`${guild.id}\`\n\n` +
              `Type \`${prefix}help\` to get started`,
          ),
        )
        .setThumbnailAccessory(
          new ThumbnailBuilder().setURL(client.user.displayAvatarURL({ size: 256 })),
        ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            `### - Invite Me\n` + `> Add me to more servers and unlock powerful features!`,
          ),
        )
        .setButtonAccessory(
          new ButtonBuilder()
            .setLabel('Invite Me')
            .setStyle(ButtonStyle.Link)
            .setURL(
              `https://discord.com/oauth2/authorize?client_id=${client.user.id}&permissions=8&scope=bot`,
            ),
        ),
    )
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            `### - Need Help?\n` + `> Join our support server for help, updates & community.`,
          ),
        )
        .setButtonAccessory(
          new ButtonBuilder()
            .setLabel('Support Server')
            .setStyle(ButtonStyle.Link)
            .setURL('https://discord.gg/DgVYYukE83'),
        ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`-# Developed by **sm0kii** • Powered by **Aira**`),
    );

  const outsideRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setDisabled(true)
      .setLabel('Comming Soon: Dashboard')
      .setStyle(ButtonStyle.Link)
      .setURL(`https://your-dashboard.com`),
  );
  return [container, outsideRow];
}
