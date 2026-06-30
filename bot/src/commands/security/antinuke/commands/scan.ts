import { icons } from '@/utils/icons';
import { buildAntinukeScanUI } from '@/commands/security/antinuke/ui/ScanUI';

function runScan(guild: any) {
  const roles = guild.roles.cache;

  const adminRoles = roles.filter((r: any) => r.permissions.has('Administrator') && !r.managed);

  const botRoles = roles.filter(
    (r: any) => r.permissions.has('Administrator') && r.members.some((m: any) => m.user.bot),
  );

  const unverified = roles.find((r: any) => r.name.toLowerCase().includes('unverified'));

  const dangerous = [];
  if (!unverified) {
    dangerous.push('- Unverified role is not setup, verification cannot work without it.');
  }

  const adminList = adminRoles.size > 0 ? adminRoles.map((r: any) => `- ${r}`).join('\n') : 'None';

  const botList = botRoles.size > 0 ? botRoles.map((r: any) => `- ${r}`).join('\n') : 'None';

  return { dangerous, adminList, botList };
}

export async function execute(interaction: any) {
  const data = runScan(interaction.guild);
  return interaction.reply(buildAntinukeScanUI(interaction.user, data));
}

export async function executePrefix(message: any) {
  const data = runScan(message.guild);
  return message.reply(buildAntinukeScanUI(message.author, data));
}
