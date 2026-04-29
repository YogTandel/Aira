import { buildAutomodConfigProgressUI } from '@/commands/automod/ui/config/ProgressUI';
import { buildAutomodConfigCompletedUI } from '@/commands/automod/ui/config/CompletedUI';

const delay = (ms: number) => new Promise((res) => setTimeout(res, ms));

/**
 * MAIN FLOW (UI ONLY - JAIL STYLE)
 */
export async function handleAutomodConfigFlow(interaction: any, i: any) {
  const guild = interaction.guild;

  /**
   * STEP 1 → INITIALIZE
   */
  await i.update({
    components: [buildAutomodConfigProgressUI(i.client, 1, i.user)],
  });

  await delay(1000);

  /**
   * STEP 2 → APPLY RULES (SIMULATED)
   */
  await i.editReply({
    components: [buildAutomodConfigProgressUI(i.client, 2, i.user)],
  });

  await delay(1000);

  /**
   * STEP 3 → FINALIZING
   */
  await i.editReply({
    components: [buildAutomodConfigProgressUI(i.client, 3, i.user)],
  });

  await delay(1500);

  /**
   * COMPLETE UI
   */
  await i.editReply({
    components: [buildAutomodConfigCompletedUI(i.client, guild, i.user)],
  });

  return true;
}
