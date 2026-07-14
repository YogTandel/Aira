import {
  LabelBuilder,
  MessageFlags,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
} from 'discord.js';
import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import {
  deleteHangmanSession,
  getHangmanSession,
  scheduleHangmanTimeout,
  setHangmanSession,
} from '@/commands/game/sessions/hangmanStore';
import { buildHangmanCard, hangmanGameEnded } from '@/commands/game/ui/HangmanUI';
import { startHangmanFromModal } from '@/commands/game/commands/hangman';
import {
  deleteRpsSession,
  determineWinner,
  getRpsSession,
  scheduleRpsTimeout,
  setRpsSession,
} from '@/commands/game/sessions/rpsStore';
import { buildRpsCard } from '@/commands/game/ui/RpsUI';

const HANGMAN_TIMEOUT_MS = 15 * 60_000;
const RPS_TIMEOUT_MS = 60_000;

function denyEphemeral(interaction: any, text: string) {
  return interaction.reply(buildSimpleReply(`${icons.cross} ${text}`, true));
}

export async function handleGameButton(interaction: any): Promise<boolean> {
  const id = String(interaction.customId ?? '');
  if (id.startsWith('hangman_make_guess:')) {
    const gameId = id.slice('hangman_make_guess:'.length);
    const session = getHangmanSession(gameId);
    if (!session || session.ended) {
      await denyEphemeral(interaction, 'This hangman game has ended.');
      return true;
    }
    if (session.customPhrase && interaction.user.id === session.starterId) {
      await denyEphemeral(
        interaction,
        'You cannot guess in your own custom-phrase hangman game.',
      );
      return true;
    }

    await interaction.showModal(
      new ModalBuilder()
        .setCustomId(`hangman_guess_modal:${gameId}`)
        .setTitle('Make a Guess')
        .addLabelComponents(
          new LabelBuilder()
            .setLabel('Guess a letter or the whole word/phrase')
            .setTextInputComponent(
              new TextInputBuilder()
                .setCustomId('hangman_guess_input')
                .setStyle(TextInputStyle.Short)
                .setRequired(true)
                .setMinLength(1)
                .setMaxLength(100)
                .setPlaceholder('Enter your guess here'),
            ),
        ),
    );
    return true;
  }

  if (id.startsWith('rps_rematch:')) {
    const gameId = id.slice('rps_rematch:'.length);
    const session = getRpsSession(gameId);
    if (!session) {
      await denyEphemeral(interaction, 'This RPS game has ended.');
      return true;
    }
    if (interaction.user.id !== session.playerA && interaction.user.id !== session.playerB) {
      await denyEphemeral(interaction, 'This is not your game. Use `/game rps` to start one.');
      return true;
    }

    session.playerAChoice = null;
    session.playerBChoice = null;
    session.lastRevealA = null;
    session.lastRevealB = null;
    session.phase = 'picking';

    const botId = interaction.client.user?.id;
    if (session.playerB === botId) {
      session.playerBChoice = ['Rock', 'Paper', 'Scissors'][
        Math.floor(Math.random() * 3)
      ] as string;
    }

    setRpsSession(session);
    await interaction.update({
      components: [buildRpsCard(session)],
      flags: MessageFlags.IsComponentsV2,
    });

    scheduleRpsTimeout(gameId, RPS_TIMEOUT_MS, async () => {
      const current = getRpsSession(gameId);
      if (!current || current.phase !== 'picking') return;
      current.phase = 'timeout';
      try {
        await interaction.message.edit({
          components: [buildRpsCard(current)],
          flags: MessageFlags.IsComponentsV2,
        });
      } catch {
        // ignore
      }
      deleteRpsSession(gameId);
    });
    return true;
  }

  return false;
}

export async function handleGameSelect(interaction: any): Promise<boolean> {
  const id = String(interaction.customId ?? '');
  if (!id.startsWith('rps_move_select:')) return false;

  const gameId = id.slice('rps_move_select:'.length);
  const session = getRpsSession(gameId);
  if (!session || session.phase !== 'picking') {
    await denyEphemeral(interaction, 'This RPS round is not accepting moves.');
    return true;
  }

  const userId = interaction.user.id;
  if (userId !== session.playerA && userId !== session.playerB) {
    await denyEphemeral(interaction, 'This is not your game. Use `/game rps` to start one.');
    return true;
  }

  const move = interaction.values?.[0] as string | undefined;
  if (!move) {
    await interaction.deferUpdate();
    return true;
  }

  if (userId === session.playerA) session.playerAChoice = move;
  if (userId === session.playerB) session.playerBChoice = move;

  if (session.playerAChoice && session.playerBChoice) {
    const winner = determineWinner(session.playerAChoice, session.playerBChoice);
    if (winner === 'A') session.playerAScore += 1;
    if (winner === 'B') session.playerBScore += 1;
    session.lastRevealA = session.playerAChoice;
    session.lastRevealB = session.playerBChoice;
    session.phase = 'result';
  }

  setRpsSession(session);
  await interaction.update({
    components: [buildRpsCard(session)],
    flags: MessageFlags.IsComponentsV2,
  });

  if (session.phase === 'picking') {
    scheduleRpsTimeout(gameId, RPS_TIMEOUT_MS, async () => {
      const current = getRpsSession(gameId);
      if (!current || current.phase !== 'picking') return;
      current.phase = 'timeout';
      try {
        await interaction.message.edit({
          components: [buildRpsCard(current)],
          flags: MessageFlags.IsComponentsV2,
        });
      } catch {
        // ignore
      }
      deleteRpsSession(gameId);
    });
  }

  return true;
}

export async function handleGameModal(interaction: any): Promise<boolean> {
  const id = String(interaction.customId ?? '');

  if (id === 'hangman_start_modal') {
    await startHangmanFromModal(interaction);
    return true;
  }

  if (id.startsWith('hangman_guess_modal:')) {
    const gameId = id.slice('hangman_guess_modal:'.length);
    const session = getHangmanSession(gameId);
    if (!session || session.ended) {
      await denyEphemeral(interaction, 'Game not found or already ended.');
      return true;
    }
    if (session.customPhrase && interaction.user.id === session.starterId) {
      await denyEphemeral(interaction, 'You cannot guess in your own game!');
      return true;
    }

    const raw = interaction.fields.getTextInputValue('hangman_guess_input')?.trim() ?? '';
    const guess = raw.toUpperCase().replace(/[^A-Z0-9 ]/g, '');
    if (!guess) {
      await denyEphemeral(
        interaction,
        'Guess cannot be empty, and cannot contain special characters.',
      );
      return true;
    }
    if (session.guesses.some((g) => g.guess.toUpperCase() === guess)) {
      await denyEphemeral(interaction, 'Someone already guessed that!');
      return true;
    }

    session.guesses.push({ guess, userId: interaction.user.id });
    const correct =
      guess.length === 1
        ? session.phrase.includes(guess)
        : session.phrase.toUpperCase() === guess;
    if (!correct) session.wrongGuesses += 1;

    if (hangmanGameEnded(session)) {
      session.ended = true;
      setHangmanSession(session);
      await interaction.update({
        components: [buildHangmanCard(session)],
        flags: MessageFlags.IsComponentsV2,
      });
      deleteHangmanSession(gameId);
      return true;
    }

    setHangmanSession(session);
    await interaction.update({
      components: [buildHangmanCard(session)],
      flags: MessageFlags.IsComponentsV2,
    });

    scheduleHangmanTimeout(gameId, HANGMAN_TIMEOUT_MS, async () => {
      const current = getHangmanSession(gameId);
      if (!current || current.ended) return;
      current.ended = true;
      try {
        await interaction.message.edit({
          components: [buildHangmanCard(current, true)],
          flags: MessageFlags.IsComponentsV2,
        });
      } catch {
        // ignore
      }
      deleteHangmanSession(gameId);
    });
    return true;
  }

  return false;
}
