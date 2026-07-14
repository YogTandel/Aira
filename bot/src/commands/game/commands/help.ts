import { buildGameHelpUI, gameV2 } from '@/commands/game/ui/HelpUI';

export async function execute(interaction: any) {
  return interaction.reply(gameV2(buildGameHelpUI(interaction.client, interaction.guild)));
}

export async function executePrefix(message: any) {
  return message.reply(gameV2(buildGameHelpUI(message.client, message.guild)));
}
