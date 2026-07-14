import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';

function flipText(userId: string) {
  const side = Math.random() < 0.5 ? 'Heads' : 'Tails';
  return `${icons.Games} <@${userId}> flipped a coin — **${side}** 🪙`;
}

export async function execute(interaction: any) {
  return interaction.reply({
    content: flipText(interaction.user.id),
    allowedMentions: { parse: [] },
  });
}

export async function executePrefix(message: any) {
  return message.reply({
    content: flipText(message.author.id),
    allowedMentions: { users: [message.author.id] },
  });
}
