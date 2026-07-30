import { buildImageHelpUI, imageV2 } from '@/commands/image/ui/HelpUI';

export async function execute(interaction: any) {
  return interaction.reply(imageV2(buildImageHelpUI(interaction.client, interaction.guild)));
}

export async function executePrefix(message: any) {
  return message.reply(imageV2(buildImageHelpUI(message.client, message.guild)));
}
