import { InteractionContextType, SlashCommandBuilder } from 'discord.js';

import * as handlers from '@/commands/profile/commands/handlers';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

export const aliases = ['prof'];

export const data = new SlashCommandBuilder()
  .setName('profile')
  .setDescription('View and manage your server profile')
  .setContexts(InteractionContextType.Guild)
  .addSubcommand((sub) => sub.setName('help').setDescription('Show profile commands'))
  .addSubcommand((sub) =>
    sub
      .setName('show')
      .setDescription('View a member\'s profile')
      .addUserOption((opt) => opt.setName('user').setDescription('Member to view')),
  )
  .addSubcommand((sub) =>
    sub
      .setName('set-age')
      .setDescription('Set your age')
      .addIntegerOption((opt) =>
        opt.setName('age').setDescription('Your age').setRequired(true).setMinValue(1).setMaxValue(150),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('set-description')
      .setDescription('Set your bio')
      .addStringOption((opt) =>
        opt.setName('description').setDescription('Your bio').setRequired(true).setMaxLength(300),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('set-gender')
      .setDescription('Set your gender')
      .addStringOption((opt) =>
        opt
          .setName('gender')
          .setDescription('Your gender')
          .setRequired(true)
          .addChoices(
            { name: 'Female', value: 'female' },
            { name: 'Male', value: 'male' },
            { name: 'Non-binary', value: 'non-binary' },
          ),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('set-pronoun')
      .setDescription('Set your pronouns')
      .addStringOption((opt) =>
        opt
          .setName('pronoun')
          .setDescription('Your pronouns')
          .setRequired(true)
          .addChoices(
            { name: 'she/her', value: 'she-her' },
            { name: 'he/him', value: 'he-him' },
            { name: 'they/them', value: 'they-them' },
            { name: 'xe/xem', value: 'xe-xem' },
            { name: 'ze/zem', value: 'ze-zem' },
            { name: 'other', value: 'other' },
          ),
      ),
  )
  .addSubcommand((sub) => sub.setName('set-birthday').setDescription('Set your birthday'));

const HANDLERS: Record<string, (i: any) => Promise<unknown>> = {
  help: handlers.executeHelp,
  show: handlers.executeShow,
  'set-age': handlers.executeSetAge,
  'set-description': handlers.executeSetDescription,
  'set-gender': handlers.executeSetGender,
  'set-pronoun': handlers.executeSetPronoun,
  'set-birthday': handlers.executeSetBirthday,
};

export async function execute(interaction: any) {
  const sub = interaction.options.getSubcommand();
  const handler = HANDLERS[sub];
  if (handler) return handler(interaction);
  return interaction.reply(buildSimpleReply(`${icons.cross} Unknown subcommand.`, true));
}

export async function executePrefix(message: any, args: string[]) {
  const sub = args[0]?.toLowerCase() ?? 'show';

  switch (sub) {
    case 'help':
      return handlers.executePrefixHelp(message);
    case 'show':
      return handlers.executePrefixShow(message, args.slice(1));
    default:
      return message.reply(
        buildSimpleReply(`${icons.info} Use \`/profile ${sub}\` to manage your profile.`, false),
      );
  }
}
