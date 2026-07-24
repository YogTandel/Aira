import { SlashCommandBuilder, type SlashCommandSubcommandGroupBuilder } from 'discord.js';

import * as curfew from '@/commands/security/curfew';
import * as honeypot from '@/commands/security/honeypot';
import * as punishpub from '@/commands/security/punishpub';
import * as scam from '@/commands/security/scam';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';
import { MAX_FLAG_AMOUNT } from '@/security/punishPub/constants';

type SecurityModule = {
  execute: (interaction: any) => Promise<any>;
  executePrefix: (message: any, args: string[]) => Promise<any>;
};

// scam/honeypot/curfew/punishpub keep their own `data` (for name + prefix routing) but are
// `skipSlashDeploy`, so they no longer consume a global slash slot — they're only
// reachable through `/security ...` on slash, and still via bare prefix directly.
// NB: this command intentionally lives outside `commands/security/` — deploy.ts stops
// recursing into a folder as soon as it finds an `index.ts` there, and `commands/security/`
// must keep recursing into antinuke/extraowner/jail/whitelist/scam/honeypot/curfew/punishpub.
const MODULES: Record<string, SecurityModule> = {
  scam: scam as unknown as SecurityModule,
  honeypot: honeypot as unknown as SecurityModule,
  curfew: curfew as unknown as SecurityModule,
  punishpub: punishpub as unknown as SecurityModule,
};

const SECTION_HINT = '`scam`, `honeypot`, `curfew`, or `punishpub`';

export const data = new SlashCommandBuilder()
  .setName('security')
  .setDescription('Security tools: scam shield, honeypot, curfew, and PunishPub')
  .addSubcommandGroup((group: SlashCommandSubcommandGroupBuilder) =>
    group
      .setName('scam')
      .setDescription('Scam image shield — catch scam images with hashing and OCR')
      .addSubcommand((sub) => sub.setName('help').setDescription('Show scam shield help'))
      .addSubcommand((sub) =>
        sub.setName('setup').setDescription('Configure scam image logging, action, and flagging'),
      ),
  )
  .addSubcommandGroup((group: SlashCommandSubcommandGroupBuilder) =>
    group
      .setName('honeypot')
      .setDescription('Honeypot trap channel — auto-punish spam bots and raiders')
      .addSubcommand((sub) => sub.setName('help').setDescription('Show honeypot help'))
      .addSubcommand((sub) =>
        sub.setName('config').setDescription('Configure the honeypot trap channel, logs, and action'),
      ),
  )
  .addSubcommandGroup((group: SlashCommandSubcommandGroupBuilder) =>
    group
      .setName('curfew')
      .setDescription("Schedule a daily window that removes everyone's Administrator permission")
      .addSubcommand((sub) => sub.setName('help').setDescription('Show curfew help'))
      .addSubcommand((sub) =>
        sub.setName('config').setDescription('Configure the curfew schedule and options'),
      ),
  )
  .addSubcommandGroup((group: SlashCommandSubcommandGroupBuilder) =>
    group
      .setName('punishpub')
      .setDescription('Punish members who send too many advertisement / invite links')
      .addSubcommand((sub) => sub.setName('help').setDescription('Show PunishPub help'))
      .addSubcommand((sub) =>
        sub
          .setName('config')
          .setDescription('Enable or disable PunishPub and set the flag limit / punishment')
          .addStringOption((opt) =>
            opt
              .setName('status')
              .setDescription('Enable or disable PunishPub')
              .setRequired(true)
              .addChoices({ name: 'ON', value: 'on' }, { name: 'OFF', value: 'off' }),
          )
          .addNumberOption((opt) =>
            opt
              .setName('amount')
              .setDescription('Max advertisement flags before punishment (required when enabling)')
              .setRequired(false)
              .setMinValue(1)
              .setMaxValue(MAX_FLAG_AMOUNT),
          )
          .addStringOption((opt) =>
            opt
              .setName('punishement')
              .setDescription('Punishment when the flag limit is reached (required when enabling)')
              .setRequired(false)
              .addChoices(
                { name: 'BAN', value: 'ban' },
                { name: 'KICK', value: 'kick' },
                { name: 'MUTE', value: 'mute' },
              ),
          ),
      ),
  );

export async function execute(interaction: any) {
  const groupName = interaction.options.getSubcommandGroup(false);
  const module = groupName ? MODULES[groupName] : undefined;

  if (!module) {
    return interaction.reply(
      buildSimpleReply(`${icons.cross} Choose a section: ${SECTION_HINT}.`, true),
    );
  }

  return module.execute(interaction);
}

export async function executePrefix(message: any, args: string[]) {
  const moduleName = args.shift()?.toLowerCase();
  const module = moduleName ? MODULES[moduleName] : undefined;

  if (!module) {
    return message.reply(
      buildSimpleReply(
        `${icons.cross} Choose a section: ${SECTION_HINT}. e.g. \`security scam help\`.`,
        true,
      ),
    );
  }

  return module.executePrefix(message, args);
}
