import { MessageFlags } from 'discord.js';
import { buildAutomodEnabledUI } from '@/commands/automod/ui/enable/EnabledUI';
import { buildAutomodAlreadyEnabledUI } from '@/commands/automod/ui/enable/AlreadyEnabledUI';
import { buildAutomodNotConfiguredUI } from '@/commands/automod/ui/config/NotConfiguredUI';
import { getAutomodRules, setAutomodEnabled } from '@/commands/automod/db/automodDb';
import { repairMissingDiscordRules } from '@/commands/automod/utils/automodRuleDefs';

async function handleEnable(source: any, guild: any, user: any, client: any) {
  const guildId = guild.id;
  const rules = await getAutomodRules(guildId);

  if (rules.length === 0) {
    return source.reply({
      components: [buildAutomodNotConfiguredUI(client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const allEnabled = rules.every((r) => r.enabled);
  if (allEnabled) {
    return source.reply({
      components: [buildAutomodAlreadyEnabledUI(client, guild, user)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  // Repair any DB-only rules from older versions, then enable on Discord
  await repairMissingDiscordRules(guild);

  const refreshedRules = await getAutomodRules(guildId);

  for (const rule of refreshedRules) {
    if (!rule.discordRuleId) continue;
    await guild.autoModerationRules.edit(rule.discordRuleId, { enabled: true }).catch(() => null);
  }

  await setAutomodEnabled(guildId, true);

  return source.reply({
    components: [buildAutomodEnabledUI(client, guild, user)],
    flags: MessageFlags.IsComponentsV2,
  });
}

export async function execute(interaction: any) {
  return handleEnable(interaction, interaction.guild, interaction.user, interaction.client);
}

export async function executePrefix(message: any) {
  return handleEnable(message, message.guild, message.author, message.client);
}
