import {
  LabelBuilder,
  MessageFlags,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
} from 'discord.js';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';
import {
  deleteHangmanSession,
  scheduleHangmanTimeout,
  setHangmanSession,
  type HangmanSession,
} from '@/commands/game/sessions/hangmanStore';
import { buildHangmanCard } from '@/commands/game/ui/HangmanUI';

const HANGMAN_TIMEOUT_MS = 15 * 60_000;
const FALLBACK_WORDS = [
  'DISCORD',
  'AIRA',
  'MUSIC',
  'GAMING',
  'HANGMAN',
  'BOT',
  'SERVER',
  'FRIENDS',
  'VICTORY',
  'CHALLENGE',
];

export function buildHangmanStartModal() {
  return new ModalBuilder()
    .setCustomId('hangman_start_modal')
    .setTitle('Start a Hangman Game')
    .addLabelComponents(
      new LabelBuilder()
        .setLabel('Word or Phrase (leave empty for random)')
        .setTextInputComponent(
          new TextInputBuilder()
            .setCustomId('hangman_phrase_input')
            .setStyle(TextInputStyle.Short)
            .setRequired(false)
            .setMaxLength(100)
            .setPlaceholder('Enter your word or phrase here'),
        ),
    );
}

async function fetchRandomWord() {
  try {
    const res = await fetch('https://random-word-api.herokuapp.com/word?number=1');
    if (!res.ok) throw new Error('api');
    const data = (await res.json()) as string[];
    if (data?.[0]) return data[0].toUpperCase();
  } catch {
    // fallback below
  }
  return FALLBACK_WORDS[Math.floor(Math.random() * FALLBACK_WORDS.length)];
}

export async function execute(interaction: any) {
  if (!interaction.guild) {
    return interaction.reply(
      buildSimpleReply(`${icons.cross} This command can only be used in a server.`, true),
    );
  }
  return interaction.showModal(buildHangmanStartModal());
}

export async function executePrefix(message: any) {
  return message.reply(
    buildSimpleReply(
      `${icons.Games} Use \`/game hangman\` to start — it opens a setup modal.`,
      false,
    ),
  );
}

export async function startHangmanFromModal(interaction: any) {
  await interaction.deferReply({ flags: MessageFlags.IsComponentsV2 });

  const raw = interaction.fields.getTextInputValue('hangman_phrase_input')?.trim() ?? '';
  let phrase = '';
  let customPhrase = false;

  if (raw) {
    phrase = raw.toUpperCase().replace(/[^A-Z0-9 ]/g, '');
    customPhrase = true;
    if (!phrase) {
      return interaction.editReply(
        buildSimpleReply(`${icons.cross} Phrase cannot be empty.`, false),
      );
    }
  } else {
    phrase = await fetchRandomWord();
  }

  const letterCount = phrase.replace(/[^A-Z]/gi, '').length;
  const maxWrongGuesses = Math.max(6, Math.min(Math.floor(letterCount / 2), 12));
  const gameId = interaction.id;

  const session: HangmanSession = {
    gameId,
    messageId: null,
    channelId: interaction.channelId,
    starterId: interaction.user.id,
    phrase,
    customPhrase,
    guesses: [],
    wrongGuesses: 0,
    maxWrongGuesses,
    ended: false,
    timeout: null,
  };
  setHangmanSession(session);

  const msg = await interaction.editReply({
    components: [buildHangmanCard(session)],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] },
  });

  session.messageId = msg.id;
  setHangmanSession(session);

  scheduleHangmanTimeout(gameId, HANGMAN_TIMEOUT_MS, async () => {
    const current = await import('@/commands/game/sessions/hangmanStore').then((m) =>
      m.getHangmanSession(gameId),
    );
    if (!current || current.ended) return;
    current.ended = true;
    try {
      await interaction.editReply({
        components: [buildHangmanCard(current, true)],
        flags: MessageFlags.IsComponentsV2,
      });
    } catch {
      // ignore
    }
    deleteHangmanSession(gameId);
  });
}
