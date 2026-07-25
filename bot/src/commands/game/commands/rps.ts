import { MessageFlags } from 'discord.js';
import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import {
  deleteRpsSession,
  scheduleRpsTimeout,
  setRpsSession,
  type RpsSession,
} from '@/commands/game/sessions/rpsStore';
import { buildRpsCard } from '@/commands/game/ui/RpsUI';

const RPS_TIMEOUT_MS = 60_000;

function armTimeout(interactionOrClient: any, session: RpsSession) {
  scheduleRpsTimeout(session.gameId, RPS_TIMEOUT_MS, async () => {
    const current = (
      await import('@/commands/game/sessions/rpsStore')
    ).getRpsSession(session.gameId);
    if (!current || current.phase === 'timeout') return;
    if (current.phase === 'result') return;
    current.phase = 'timeout';
    try {
      const channel = await interactionOrClient.channels?.fetch?.(current.channelId).catch(() => null)
        ?? interactionOrClient.channel;
      const msg = current.messageId
        ? await channel?.messages?.fetch?.(current.messageId).catch(() => null)
        : null;
      if (msg) {
        await msg.edit({
          components: [buildRpsCard(current)],
          flags: MessageFlags.IsComponentsV2,
        });
      } else if (interactionOrClient.editReply) {
        await interactionOrClient.editReply({
          components: [buildRpsCard(current)],
          flags: MessageFlags.IsComponentsV2,
        });
      }
    } catch {
      // ignore
    }
    deleteRpsSession(session.gameId);
  });
}

export async function execute(interaction: any) {
  if (!interaction.guild) {
    return interaction.reply(
      buildSimpleReply(`${icons.cross} This command can only be used in a server.`, true),
    );
  }

  const opponent = interaction.options.getUser('opponent', true);
  const playerA = interaction.user.id;
  const playerB = opponent.id;

  if (playerB === playerA) {
    return interaction.reply(
      buildSimpleReply(`${icons.cross} You cannot play against yourself.`, true),
    );
  }

  await interaction.deferReply({ flags: MessageFlags.IsComponentsV2 });

  const gameId = interaction.id;
  const session: RpsSession = {
    gameId,
    messageId: null,
    channelId: interaction.channelId,
    playerA,
    playerB,
    playerAChoice: null,
    playerBChoice:
      playerB === interaction.client.user.id
        ? (['Rock', 'Paper', 'Scissors'][Math.floor(Math.random() * 3)] as string)
        : null,
    playerAScore: 0,
    playerBScore: 0,
    lastRevealA: null,
    lastRevealB: null,
    phase: 'picking',
    timeout: null,
  };
  setRpsSession(session);

  const msg = await interaction.editReply({
    components: [buildRpsCard(session)],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] },
  });
  session.messageId = msg.id;
  setRpsSession(session);
  armTimeout(interaction, session);
}

export async function executePrefix(message: any, args: string[]) {
  const mention = args[0]?.match(/^<@!?(\d+)>$/);
  const id = mention?.[1] ?? (/^\d{17,20}$/.test(args[0] ?? '') ? args[0] : null);
  if (!id) {
    return message.reply(
      buildSimpleReply(`${icons.cross} Usage: \`game rps @user\``, false),
    );
  }

  const opponent =
    message.mentions.users.first() ??
    (await message.client.users.fetch(id).catch(() => null));
  if (!opponent) {
    return message.reply(buildSimpleReply(`${icons.cross} Could not find that user.`, false));
  }
  if (opponent.id === message.author.id) {
    return message.reply(
      buildSimpleReply(`${icons.cross} You cannot play against yourself.`, false),
    );
  }

  const gameId = message.id;
  const session: RpsSession = {
    gameId,
    messageId: null,
    channelId: message.channel.id,
    playerA: message.author.id,
    playerB: opponent.id,
    playerAChoice: null,
    playerBChoice:
      opponent.id === message.client.user.id
        ? (['Rock', 'Paper', 'Scissors'][Math.floor(Math.random() * 3)] as string)
        : null,
    playerAScore: 0,
    playerBScore: 0,
    lastRevealA: null,
    lastRevealB: null,
    phase: 'picking',
    timeout: null,
  };
  setRpsSession(session);

  const msg = await message.reply({
    components: [buildRpsCard(session)],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] },
  });
  session.messageId = msg.id;
  setRpsSession(session);
  armTimeout(message.client, session);
}
