import { MessageFlags } from 'discord.js';
import { buildAutomodDisabledUI } from '@/commands/automod/ui/disable/DisabledUI';
import { buildAutomodAlreadyDisabledUI } from '@/commands/automod/ui/disable/AlreadyDisabledUI';
import { buildAutomodNotConfiguredUI } from '@/commands/automod/ui/config/NotConfiguredUI';
import { getAutomodRules, setAutomodEnabled } from '@/commands/automod/db/automodDb';

async function handleDisable(source: any, guild: any, user: any, client: any) {
  const guildId = guild.id;
  const rules = await getAutomodRules(guildId);

  if (rules.length === 0) {
    return source.reply({
      components: [buildAutomodNotConfiguredUI(client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const allDisabled = rules.every((r) => !r.enabled);
  if (allDisabled) {
    return source.reply({
      components: [buildAutomodAlreadyDisabledUI(client, guild, user)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  // Disable each Discord AutoMod rule
  for (const rule of rules) {
    if (!rule.discordRuleId) continue;
    await guild.autoModerationRules.edit(rule.discordRuleId, { enabled: false }).catch(() => null);
  }

  await setAutomodEnabled(guildId, false);

  return source.reply({
    components: [buildAutomodDisabledUI(client, guild, user)],
    flags: MessageFlags.IsComponentsV2,
  });
}

export async function execute(interaction: any) {
  return handleDisable(interaction, interaction.guild, interaction.user, interaction.client);
}

export async function executePrefix(message: any) {
  return handleDisable(message, message.guild, message.author, message.client);
}
