import { MessageFlags } from 'discord.js';

import { db } from '@/db';
import { eq } from 'drizzle-orm';
import { extraOwners } from '@/db/schema';

import { buildExtraOwnerListUI } from '@/commands/security/extraowner/ui/list/ListUI';
import { buildExtraOwnerListEmptyUI } from '@/commands/security/extraowner/ui/list/EmptyUI';

/**
 * SLASH
 */
export async function execute(interaction: any) {
  const guild = interaction.guild;
  const guildId = guild.id;

  const data = await db.select().from(extraOwners).where(eq(extraOwners.guildId, guildId));

  if (!data || data.length === 0) {
    return interaction.reply({
      components: [buildExtraOwnerListEmptyUI(interaction.client, guild)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const ui = await buildExtraOwnerListUI(interaction.client, guild, data);

  return interaction.reply({
    components: [ui],
    flags: MessageFlags.IsComponentsV2,
  });
}

/**
 * PREFIX
 */
export async function executePrefix(message: any) {
  const guild = message.guild;
  const guildId = guild.id;

  const data = await db.select().from(extraOwners).where(eq(extraOwners.guildId, guildId));

  if (!data || data.length === 0) {
    return message.reply({
      components: [buildExtraOwnerListEmptyUI(message.client, guild)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const ui = await buildExtraOwnerListUI(message.client, guild, data);

  return message.reply({
    components: [ui],
    flags: MessageFlags.IsComponentsV2,
  });
}
