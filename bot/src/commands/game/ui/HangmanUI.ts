import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  TextDisplayBuilder,
} from 'discord.js';
import type { HangmanSession } from '@/commands/game/sessions/hangmanStore';

export function buildHangmanCard(session: HangmanSession, timeout = false) {
  const container = new ContainerBuilder().setAccentColor(0xfff200);
  container.addTextDisplayComponents(new TextDisplayBuilder().setContent('# 🎯 Hangman'));

  if (timeout || !session.phrase) {
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`## ${session.phrase || '???'}`),
      new TextDisplayBuilder().setContent('### ⏰ Game Over! The game has timed out!'),
    );
    return container;
  }

  const guessedLetters = session.guesses
    .filter((g) => g.guess.length === 1)
    .map((g) => g.guess.toUpperCase());

  const displayPhrase = session.phrase
    .split('')
    .map((char) => {
      if (char === ' ') return '   ';
      if (guessedLetters.includes(char.toUpperCase())) return char;
      return '\\_';
    })
    .join('');

  const phraseWon = session.guesses.some(
    (g) => g.guess.toUpperCase() === session.phrase.toUpperCase(),
  );
  const lettersWon = session.phrase
    .split('')
    .every((c) => c === ' ' || guessedLetters.includes(c.toUpperCase()));
  const gameWon = phraseWon || lettersWon;

  if (gameWon) {
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`## ${session.phrase}`),
    );

    let winningMove = null as (typeof session.guesses)[number] | null | undefined;
    if (phraseWon) {
      winningMove = session.guesses.find(
        (g) => g.guess.toUpperCase() === session.phrase.toUpperCase(),
      );
    } else {
      const requiredLetters = [
        ...new Set(session.phrase.replace(/[^A-Z]/g, '').split('')),
      ];
      const correctLetterGuesses = session.guesses.filter(
        (g) => g.guess.length === 1 && session.phrase.includes(g.guess.toUpperCase()),
      );
      for (let i = correctLetterGuesses.length - 1; i >= 0; i--) {
        const upTo = correctLetterGuesses.slice(0, i + 1).map((g) => g.guess.toUpperCase());
        if (requiredLetters.every((letter) => upTo.includes(letter))) {
          winningMove = correctLetterGuesses[i];
          break;
        }
      }
    }

    if (winningMove) {
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          `### 🎉 <@${winningMove.userId}> won the game with **${winningMove.guess}**!`,
        ),
      );
    } else {
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent('### 🎉 Congratulations! You guessed the phrase!'),
      );
    }

    return container;
  }

  if (session.wrongGuesses >= session.maxWrongGuesses) {
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`## ${session.phrase}`),
      new TextDisplayBuilder().setContent('### ❌ Game Over! You ran out of lives!'),
    );
    return container;
  }

  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(`## ${displayPhrase}`),
  );

  const letterGuesses = session.guesses.filter((g) => g.guess.length === 1);
  const phraseGuesses = session.guesses.filter((g) => g.guess.length > 1);
  const correctLetters = letterGuesses.filter((g) =>
    session.phrase.includes(g.guess.toUpperCase()),
  );
  const wrongLetters = letterGuesses.filter(
    (g) => !session.phrase.includes(g.guess.toUpperCase()),
  );
  const wrongPhrases = phraseGuesses.filter(
    (g) => g.guess.toUpperCase() !== session.phrase.toUpperCase(),
  );

  const allCorrect = correctLetters.map(
    (g) => `**${g.guess.toUpperCase()}** - <@${g.userId}>`,
  );
  if (allCorrect.length) {
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`**✅ Correct Guesses**\n${allCorrect.join(', ')}`),
    );
  }

  const allWrong = [
    ...wrongLetters.map((g) => `**${g.guess.toUpperCase()}** - <@${g.userId}>`),
    ...wrongPhrases.map((g) => `**${g.guess.toUpperCase()}** - <@${g.userId}>`),
  ];
  if (allWrong.length) {
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`**❌ Wrong Guesses**\n${allWrong.join(', ')}`),
    );
  }

  const livesLeft = session.maxWrongGuesses - session.wrongGuesses;
  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      `**Lives Left**: ${'❤️'.repeat(livesLeft)}${'💀'.repeat(session.maxWrongGuesses - livesLeft)}`,
    ),
  );

  container.addActionRowComponents(
    new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId(`hangman_make_guess:${session.gameId}`)
        .setLabel('Make a guess')
        .setStyle(ButtonStyle.Primary),
    ),
  );

  return container;
}

export function hangmanGameEnded(session: HangmanSession) {
  if (session.wrongGuesses >= session.maxWrongGuesses) return true;
  const guessedLetters = session.guesses
    .filter((g) => g.guess.length === 1)
    .map((g) => g.guess.toUpperCase());
  const phraseWon = session.guesses.some(
    (g) => g.guess.toUpperCase() === session.phrase.toUpperCase(),
  );
  if (phraseWon) return true;
  return session.phrase
    .split('')
    .every((c) => c === ' ' || guessedLetters.includes(c.toUpperCase()));
}
