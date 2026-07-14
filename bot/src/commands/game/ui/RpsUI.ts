import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  StringSelectMenuBuilder,
  TextDisplayBuilder,
} from 'discord.js';
import {
  determineWinner,
  getMoveEmoji,
  type RpsSession,
} from '@/commands/game/sessions/rpsStore';

export function buildRpsCard(session: RpsSession) {
  const container = new ContainerBuilder().setAccentColor(0xfff200);
  container.addTextDisplayComponents(new TextDisplayBuilder().setContent('## RPS ✊✋✌️'));

  if (session.playerAScore > 0 || session.playerBScore > 0) {
    const label = session.phase === 'timeout' ? 'Final ' : '';
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `### ${label}Score: <@${session.playerA}> **${session.playerAScore}** - **${session.playerBScore}** <@${session.playerB}>`,
      ),
    );
  } else {
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `### <@${session.playerA}> has challenged <@${session.playerB}>!`,
      ),
    );
  }

  if (session.phase === 'picking') {
    const waiting: string[] = [];
    if (!session.playerAChoice) waiting.push(`<@${session.playerA}>`);
    if (!session.playerBChoice) waiting.push(`<@${session.playerB}>`);
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `⏳ Waiting for ${waiting.join(' & ')} to select a move...`,
      ),
    );
    container.addActionRowComponents(
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId(`rps_move_select:${session.gameId}`)
          .setPlaceholder('Select a move')
          .addOptions(
            { label: 'Rock', value: 'Rock', emoji: '✊' },
            { label: 'Paper', value: 'Paper', emoji: '✋' },
            { label: 'Scissors', value: 'Scissors', emoji: '✌️' },
          ),
      ),
    );
  }

  if (session.phase === 'result' && session.lastRevealA && session.lastRevealB) {
    const winner = determineWinner(session.lastRevealA, session.lastRevealB);
    const winnerId = winner === 'tie' ? null : winner === 'A' ? session.playerA : session.playerB;
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `<@${session.playerA}> chose ${session.lastRevealA} ${getMoveEmoji(session.lastRevealA)} and <@${session.playerB}> chose ${session.lastRevealB} ${getMoveEmoji(session.lastRevealB)}`,
      ),
      new TextDisplayBuilder().setContent(
        winner === 'tie' ? `🤝 It's a tie!` : `<@${winnerId}> wins! 🎉`,
      ),
    );
    container.addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId(`rps_rematch:${session.gameId}`)
          .setLabel('Keep Playing?')
          .setStyle(ButtonStyle.Primary)
          .setEmoji('🔁'),
      ),
    );
  }

  if (session.phase === 'timeout') {
    if (!session.playerAChoice && !session.playerBChoice) {
      if (session.playerAScore === 0 && session.playerBScore === 0) {
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`⌛ Nobody made a move... stalemate!`),
        );
      }
    } else if (!session.playerAChoice) {
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          `😴 <@${session.playerA}> fell asleep at the keyboard!`,
        ),
      );
    } else if (!session.playerBChoice) {
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          `😴 <@${session.playerB}> fell asleep at the keyboard!`,
        ),
      );
    }
  }

  return container;
}
