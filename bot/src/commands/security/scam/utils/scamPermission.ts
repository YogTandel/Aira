import { hasAntinukeAccess } from '@/commands/security/antinuke/utils/antinukePermission';

/** Same access model as antinuke: owner, bot owner, extraowner, admin/manage with role hierarchy. */
export async function hasScamAccess(interactionOrMessage: any): Promise<boolean> {
  return hasAntinukeAccess(interactionOrMessage);
}
