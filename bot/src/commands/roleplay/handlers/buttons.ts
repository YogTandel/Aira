import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';
import { FUN_V2_FLAGS } from '@/commands/fun/ui/funV2';
import { buildRoleplayResponse, isRoleplayAction } from '@/commands/roleplay/handlers';

export async function handleRoleplayButton(interaction: any): Promise<boolean> {
  const customId = interaction.customId as string;
  if (!customId.includes('_back_')) return false;

  const parts = customId.split('_back_');
  if (parts.length !== 2) return false;

  const action = parts[0];
  if (!isRoleplayAction(action)) return false;

  const ids = parts[1].split('_');
  if (ids.length !== 2) return false;

  const [initiatorId, targetId] = ids;

  if (interaction.user.id !== targetId) {
    await interaction.reply(buildSimpleReply(`${icons.cross} This button is not for you.`, true));
    return true;
  }

  try {
    await interaction.deferReply({ flags: FUN_V2_FLAGS });

    const initiator = await interaction.client.users.fetch(initiatorId);
    const responder = interaction.user;
    const payload = await buildRoleplayResponse(action, responder, initiator, false);

    await interaction.editReply(payload);
  } catch {
    await interaction.editReply(
      buildSimpleReply(`${icons.cross} Failed to process roleplay action.`, false),
    );
  }

  return true;
}
