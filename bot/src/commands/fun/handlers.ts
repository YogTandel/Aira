import {
  ActionRowBuilder,
  AttachmentBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
  MessageFlags,
  TextDisplayBuilder,
  type User,
} from 'discord.js';

import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import {
  funTitle,
  funV2Reply,
  simpleFunContainer,
  userSection,
} from '@/commands/fun/ui/funV2';
import { createProgressBar } from '@/commands/fun/utils/progressBar';
import { emojify } from '@/commands/fun/utils/emojify';
import { PICKUP_LINES } from '@/commands/fun/utils/pickupLines';
import { getRandomGif } from '@/commands/fun/utils/gifHelper';
import {
  generateFakeMessageCard,
  getFakeMessageThemes,
} from '@/commands/fun/utils/fakeMessageCard';

const MEME_SUBREDDITS = ['memes', 'me_irl', 'dankmemes', 'comedyheaven', 'Animemes'];

const RIZZ_FALLBACK = [
  'Are you a magician? Because whenever I look at you, everyone else disappears.',
  'Do you have a map? I just keep getting lost in your eyes.',
  "Are you a Wi-Fi router? Because I'm feeling a strong connection.",
  "If you were a vegetable, you'd be a 'cute-cumber'.",
];

const HACK_PARTS = ['8', '3821', '23', '21', '313', '43', '29', '76', '11', '9', '44', '470', '318', '26', '69'];

const TOKEN_CHARS =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz0123456789'.split('');

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function resolveUserFromPrefix(message: any, args: string[]) {
  return message.mentions.users.first() ?? null;
}

function missingUserReply(message: any) {
  return message.reply(buildSimpleReply(`${icons.cross} Mention a user.`, false));
}

function gayReaction(rate: number) {
  if (rate === 0) return 'Completely straight';
  if (rate <= 20) return 'Barely any rainbow vibes';
  if (rate <= 40) return 'A little fruity...';
  if (rate <= 60) return 'Definitely questioning';
  if (rate <= 80) return 'Rainbow flag unlocked';
  if (rate < 100) return 'Pride parade organizer';
  return 'Maximum gay achieved!';
}

function dumbReaction(rate: number, special?: 'dumb' | 'smart') {
  if (special === 'dumb') return 'The dumbest person to ever exist... beyond measurement!';
  if (special === 'smart') return 'Sucks to be you bozo';
  if (rate === 0) return 'Genius level IQ detected!';
  if (rate <= 20) return 'Pretty smart actually...';
  if (rate <= 40) return 'Average brain capacity';
  if (rate <= 60) return 'Hmmm... questionable decisions';
  if (rate <= 80) return 'Brain cells leaving the chat';
  if (rate < 100) return 'How do you remember to breathe?';
  return 'Certified smooth brain moment';
}

function simpReaction(rate: number) {
  if (rate === 0) return 'Completely immune to simping';
  if (rate <= 20) return 'Strong and independent';
  if (rate <= 40) return 'Only simps a little bit...';
  if (rate <= 60) return 'Down bad occasionally';
  if (rate <= 80) return 'Would donate their life savings';
  if (rate < 100) return 'Professional simp certified';
  return 'Ultimate simp lord detected';
}

async function roleplayGifAction(
  actor: User,
  target: User,
  searchTerm: string,
  title: string,
) {
  const gifUrl = await getRandomGif(searchTerm);
  const container = new ContainerBuilder()
    .addTextDisplayComponents(funTitle(title))
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`**${actor.username}** → **${target.username}**`),
    );

  if (gifUrl) {
    container.addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(gifUrl)),
    );
  }

  return funV2Reply(container);
}

export async function runMeme(source: any, isSlash: boolean) {
  if (isSlash) await source.deferReply({ flags: MessageFlags.IsComponentsV2 });

  const subreddit = MEME_SUBREDDITS[Math.floor(Math.random() * MEME_SUBREDDITS.length)];

  try {
    const res = await fetch(`https://www.reddit.com/r/${subreddit}/random/.json`);
    const json = (await res.json()) as any[];

    if (!json?.[0]) {
      const payload = funV2Reply(
        simpleFunContainer('No Memes Found', "Couldn't fetch a meme right now. Your life is the meme!"),
      );
      return isSlash ? source.editReply(payload) : source.reply(payload);
    }

    const data = json[0].data.children[0].data;
    const container = new ContainerBuilder()
      .addTextDisplayComponents(funTitle('Reddit Meme'))
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`**${data.title}**\nby u/${data.author} in r/${subreddit}`),
      )
      .addMediaGalleryComponents(
        new MediaGalleryBuilder().addItems(
          new MediaGalleryItemBuilder().setURL(data.url).setDescription(data.title),
        ),
      )
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`${data.ups || 0} upvotes | ${data.num_comments || 0} comments`),
      )
      .addActionRowComponents(
        new ActionRowBuilder<ButtonBuilder>().addComponents(
          new ButtonBuilder()
            .setLabel('View on Reddit')
            .setStyle(ButtonStyle.Link)
            .setURL(`https://reddit.com${data.permalink}`),
        ),
      );

    const payload = { ...funV2Reply(container), allowedMentions: { parse: [] as const } };
    return isSlash ? source.editReply(payload) : source.reply(payload);
  } catch {
    const payload = funV2Reply(
      simpleFunContainer('Reddit API Error', 'Failed to fetch meme from Reddit. Please try again later.'),
    );
    return isSlash ? source.editReply(payload) : source.reply(payload);
  }
}

export async function runHack(source: any, target: User, isSlash: boolean) {
  const processing = funV2Reply(
    simpleFunContainer(
      'Hacking In Progress',
      'Connecting to Discord servers...\nBypassing security...\nExtracting user data...',
    ),
  );

  const randomPass = HACK_PARTS[Math.floor(Math.random() * HACK_PARTS.length)];
  const randomPass2 = Math.random().toString(36).substring(2, 5);
  const cleanUsername = target.username.replace(/[^a-zA-Z0-9]/g, '');
  const actor = isSlash ? source.user : source.author;

  const container = new ContainerBuilder()
    .addTextDisplayComponents(funTitle('Hack Complete'))
    .addSectionComponents(
      userSection(
        target,
        '**"Extracted" Data**',
        `**User:** ${target}\n**E-Mail:** ${cleanUsername}${randomPass}@gmail.com\n**Password:** ${target.username}@${randomPass2}`,
      ),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`"Hacked" by ${actor.username}`),
    );

  if (isSlash) {
    await source.reply(processing);
    await sleep(2000);
    return source.editReply(funV2Reply(container));
  }

  const msg = await source.reply(processing);
  await sleep(2000);
  return msg.edit(funV2Reply(container));
}

export async function runHowgay(source: any, target: User) {
  const rate = Math.floor(Math.random() * 101);
  const container = new ContainerBuilder()
    .addTextDisplayComponents(funTitle('Gay Rate Checker'))
    .addSectionComponents(
      userSection(
        target,
        `**${target} is ${rate}% gay!**\n${createProgressBar(rate)}\n\n*${gayReaction(rate)}*`,
      ),
    );

  return source.reply(funV2Reply(container));
}

export async function runHowdumb(source: any, target: User) {
  const specialDumbId = '544047377540186114';
  const specialSmartId = '1124248109472550993';
  const isDumb = target.id === specialDumbId;
  const isSmart = target.id === specialSmartId;
  const special = isDumb ? 'dumb' : isSmart ? 'smart' : undefined;
  const rate = isDumb ? 101 : Math.floor(Math.random() * 101);

  const displayText = isSmart
    ? `**${target} is 1000% more intelligent than you!**\n\n*${dumbReaction(rate, special)}*`
    : `**${target} is ${rate}% dumb!**\n\n*${dumbReaction(rate, special)}*`;

  const container = new ContainerBuilder()
    .addTextDisplayComponents(funTitle('Dumb Rate Checker'))
    .addSectionComponents(userSection(target, displayText));

  return source.reply(funV2Reply(container));
}

export async function runSimprate(source: any, target: User) {
  const rate = Math.floor(Math.random() * 101);
  const container = new ContainerBuilder()
    .addTextDisplayComponents(funTitle('Simp Rate Checker'))
    .addSectionComponents(
      userSection(target, `**${target.username} is ${rate}% simp!**\n\n*${simpReaction(rate)}*`),
    );

  return source.reply(funV2Reply(container));
}

export async function runKill(source: any, actor: User, target: User) {
  return source.reply(await roleplayGifAction(actor, target, 'anime kill', 'Kill Action'));
}

export async function runBully(source: any, actor: User, target: User) {
  return source.reply(await roleplayGifAction(actor, target, 'anime bully', 'Bully Action'));
}

export async function runBackshots(source: any, actor: User, target: User) {
  return source.reply(await roleplayGifAction(actor, target, 'anime fight', 'Backshots Action'));
}

export async function runLick(source: any, actor: User, target: User) {
  return source.reply(await roleplayGifAction(actor, target, 'anime lick', 'Lick Action'));
}

export async function runDare(source: any) {
  try {
    const res = await fetch('https://api.truthordarebot.xyz/v1/dare?rating=pg13');
    const data = (await res.json()) as { question?: string };
    const user = source.user ?? source.author;
    const container = new ContainerBuilder()
      .addTextDisplayComponents(funTitle('Dare Challenge'))
      .addSectionComponents(userSection(user, data.question ?? 'No dare found.'));

    return source.reply(funV2Reply(container));
  } catch {
    return source.reply(
      funV2Reply(simpleFunContainer('Error', 'Could not retrieve a dare. Please try again later.'), true),
    );
  }
}

export async function runTruth(source: any) {
  try {
    const res = await fetch('https://api.truthordarebot.xyz/v1/truth?rating=pg13');
    const data = (await res.json()) as { question?: string };
    const user = source.user ?? source.author;
    const container = new ContainerBuilder()
      .addTextDisplayComponents(funTitle('Truth Challenge'))
      .addSectionComponents(userSection(user, data.question ?? 'No truth found.'));

    return source.reply(funV2Reply(container));
  } catch {
    return source.reply(
      funV2Reply(
        simpleFunContainer('Error', 'Could not retrieve a truth question. Please try again later.'),
        true,
      ),
    );
  }
}

export async function runPickup(source: any) {
  const user = source.user ?? source.author;
  const line = PICKUP_LINES[Math.floor(Math.random() * PICKUP_LINES.length)];
  const container = new ContainerBuilder()
    .addTextDisplayComponents(funTitle('Pickup Line'))
    .addSectionComponents(userSection(user, line));

  return source.reply(funV2Reply(container));
}

export async function runNitro(source: any) {
  return source.reply(
    funV2Reply(
      simpleFunContainer(
        'Free Nitro Gift',
        "Here's your free nitro gift!\n\nhttps://discord.gift/pnQQ9KxKuMqT2KNxHuKANhvc",
      ),
    ),
  );
}

export async function runToken(source: any, target: User) {
  let token = '';
  for (let i = 0; i < 59; i++) {
    token += TOKEN_CHARS[Math.floor(Math.random() * TOKEN_CHARS.length)];
  }

  const container = new ContainerBuilder()
    .addTextDisplayComponents(funTitle('Fake Token Generator'))
    .addSectionComponents(
      userSection(target, `**${target.username}'s Token**`, `\`\`\`\n${token}\`\`\``),
    );

  return source.reply(funV2Reply(container));
}

export async function runTextToEmoji(source: any, text: string) {
  const user = source.user ?? source.author;
  const container = new ContainerBuilder()
    .addTextDisplayComponents(funTitle('Text to Emoji'))
    .addSectionComponents(userSection(user, `**Original:** ${text}`))
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(`**Result:**\n${emojify(text)}`));

  return source.reply(funV2Reply(container));
}

export async function runRickroll(source: any, url: string, isSlash: boolean) {
  const urlRegex = /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([/\w .-]*)*\/?$/i;
  if (!urlRegex.test(url)) {
    const payload = funV2Reply(simpleFunContainer('Invalid URL', 'The provided URL format is invalid!'), true);
    return source.reply(payload);
  }

  const loading = funV2Reply(
    simpleFunContainer('Analyzing URL', 'Checking for Rick Roll content...'),
  );

  const editTarget = isSlash
    ? (await source.reply(loading), source)
    : await source.reply(loading);

  try {
    const res = await fetch(url, {
      redirect: 'follow',
      signal: AbortSignal.timeout(10_000),
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; AiraBot/1.0)' },
    });
    const body = (await res.text()).toLowerCase();
    const phrases = ['rickroll', 'rick roll', 'rick astley', 'never gonna give you up'];
    const detected = phrases.some((p) => body.includes(p));

    const container = new ContainerBuilder()
      .addTextDisplayComponents(funTitle('Rick Roll Detector'))
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**URL:** ${url}`,
            `**Status:** ${detected ? 'Rick Roll DETECTED!' : 'Safe — no Rick Roll found'}`,
            detected ? 'You were about to get Rick Rolled!' : 'This URL appears to be Rick Roll free!',
          ].join('\n'),
        ),
      );

    const final = funV2Reply(container);
    return isSlash ? editTarget.editReply(final) : editTarget.edit(final);
  } catch {
    const final = funV2Reply(
      simpleFunContainer(
        'URL Check Failed',
        'Failed to check the URL. It might be invalid, unreachable, or protected.',
      ),
    );
    return isSlash ? editTarget.editReply(final) : editTarget.edit(final);
  }
}

export async function runRizz(source: any, target: User, isSlash: boolean) {
  if (isSlash) await source.deferReply({ flags: MessageFlags.IsComponentsV2 });

  let rizzLine: string | undefined;
  try {
    const res = await fetch('https://rizz-api.vercel.app/api/random');
    const data = (await res.json()) as { text?: string; line?: string };
    rizzLine = data.text ?? data.line;
  } catch {
    rizzLine = RIZZ_FALLBACK[Math.floor(Math.random() * RIZZ_FALLBACK.length)];
  }

  if (!rizzLine) {
    rizzLine = RIZZ_FALLBACK[Math.floor(Math.random() * RIZZ_FALLBACK.length)];
  }

  const actor = source.user ?? source.author;
  const prefix = target.id !== actor.id ? `Hey ${target}, ` : '';
  const container = new ContainerBuilder()
    .addTextDisplayComponents(funTitle('Rizz Logic'))
    .addSectionComponents(userSection(target, `${prefix}${rizzLine}`));

  const payload = funV2Reply(container);
  return isSlash ? source.editReply(payload) : source.reply(payload);
}

export async function runWizz(source: any, isSlash: boolean) {
  const guild = source.guild;
  if (!guild) {
    return source.reply(buildSimpleReply(`${icons.cross} This command only works in a server.`, false));
  }

  const loading = funV2Reply(
    simpleFunContainer(
      'Starting Wizz Process',
      `Wizzing ${guild.name}, will take ~22 seconds to complete...`,
    ),
  );

  const editTarget = isSlash ? (await source.reply(loading), source) : await source.reply(loading);

  const steps = [
    'Changing all guild settings...',
    `Deleting **${guild.roles.cache.size}** Roles...`,
    `Deleting **${guild.channels.cache.size}** Channels...`,
    'Deleting Webhooks...',
    'Deleting emojis...',
    'Installing Ban Wave...',
  ];

  for (const step of steps) {
    await sleep(1000);
    const stepPayload = funV2Reply(simpleFunContainer('Wizz in Progress', step));
    if (isSlash) await editTarget.editReply(stepPayload);
    else await editTarget.edit(stepPayload);
  }

  await sleep(2000);
  const user = source.user ?? source.author;
  const container = new ContainerBuilder()
    .addTextDisplayComponents(funTitle('Wizz Complete'))
    .addSectionComponents(
      userSection(
        user,
        `**Successfully Wizzed ${guild.name}**\nDon't worry, this is all fake!`,
        `Wizzed by ${user.username}`,
      ),
    );

  const final = funV2Reply(container);
  return isSlash ? editTarget.editReply(final) : editTarget.edit(final);
}

export async function runFakeMessage(
  source: any,
  options: {
    user: User;
    message: string;
    theme?: string | null;
    timestamp?: string | null;
    app?: boolean | null;
    verified?: boolean | null;
  },
  isSlash: boolean,
) {
  if (isSlash) await source.deferReply({ flags: MessageFlags.IsComponentsV2 });

  try {
    if (isSlash) {
      await source.editReply(
        funV2Reply(simpleFunContainer('Generating', 'Generating fake message card...')),
      );
    }

    const user = await source.client.users.fetch(options.user.id, { force: true });
    const avatarURL = user.displayAvatarURL({ extension: 'png', size: 512, forceStatic: true });
    const avatarDecorationURL = user.avatarDecorationData
      ? user.avatarDecorationURL({ size: 512 })
      : null;

    const imageBuffer = await generateFakeMessageCard({
      username: user.displayName || user.username,
      message: options.message,
      avatarURL,
      avatarDecorationURL,
      theme: options.theme ?? 'dark',
      timestamp: options.timestamp ?? null,
      bot: options.app ?? false,
      verified: options.verified ?? false,
    });

    const attachment = new AttachmentBuilder(imageBuffer, { name: 'fakemessage.png' });
    const themes = getFakeMessageThemes();
    const themeName = themes[options.theme ?? 'dark']?.name ?? 'Dark';

    const container = new ContainerBuilder()
      .addTextDisplayComponents(funTitle(`Fake Message — ${themeName}`))
      .addMediaGalleryComponents(
        new MediaGalleryBuilder().addItems(
          new MediaGalleryItemBuilder()
            .setURL('attachment://fakemessage.png')
            .setDescription(`Fake message by ${user.username}`),
        ),
      );

    const payload = {
      ...funV2Reply(container),
      files: [attachment],
    };

    return isSlash ? source.editReply(payload) : source.reply(payload);
  } catch {
    const payload = funV2Reply(
      simpleFunContainer('Error', 'Failed to generate fake message card. Please try again.'),
    );
    return isSlash ? source.editReply(payload) : source.reply(payload);
  }
}

export { resolveUserFromPrefix, missingUserReply };
