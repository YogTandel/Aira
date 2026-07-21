import { SlashCommandBuilder, type SlashCommandSubcommandGroupBuilder } from 'discord.js';

import * as curfew from '@/commands/security/curfew';
import * as honeypot from '@/commands/security/honeypot';
import * as scam from '@/commands/security/scam';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

type SecurityModule = {
  execute: (interaction: any) => Promise<any>;
  executePrefix: (message: any, args: string[]) => Promise<any>;
};

// scam/honeypot/curfew keep their own `data` (for name + prefix routing) but are
// `skipSlashDeploy`, so they no longer consume a global slash slot — they're only
// reachable through `/security <group> ...` on slash, and still via prefix directly.
// NB: this command intentionally lives outside `commands/security/` — deploy.ts stops
// recursing into a folder as soon as it finds an `index.ts` there, and `commands/security/`
// must keep recursing into antinuke/extraowner/jail/whitelist/scam/honeypot/curfew.
const MODULES: Record<string, SecurityModule> = {
  scam: scam as unknown as SecurityModule,
  honeypot: honeypot as unknown as SecurityModule,
  curfew: curfew as unknown as SecurityModule,
};

export const data = new SlashCommandBuilder()
  .setName('security')
  .setDescription('Security tools: scam shield, honeypot trap, and curfew scheduling')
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
  );

export async function execute(interaction: any) {
  const groupName = interaction.options.getSubcommandGroup(false);
  const module = groupName ? MODULES[groupName] : undefined;

  if (!module) {
    return interaction.reply(
      buildSimpleReply(`${icons.cross} Choose a section: \`scam\`, \`honeypot\`, or \`curfew\`.`, true),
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
        `${icons.cross} Choose a section: \`scam\`, \`honeypot\`, or \`curfew\`. e.g. \`security scam help\`.`,
        true,
      ),
    );
  }

  return module.executePrefix(message, args);
}
