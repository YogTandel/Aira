import { InteractionContextType, SlashCommandBuilder } from 'discord.js';

export function guildSlash(name: string, description: string) {
  return new SlashCommandBuilder()
    .setName(name)
    .setDescription(description)
    .setContexts(InteractionContextType.Guild);
}
