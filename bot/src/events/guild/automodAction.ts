import { isInWhitelist } from '@/commands/automod/db/automodDb';
import { icons } from '@/utils/icons';
import { logger } from '@/utils/logger';

/**
 * Handle Discord AutoMod actions - check if user/role is whitelisted
 * If whitelisted, undo the punishment
 */
export default async function automodActionHandler(action: any) {
  try {
    const guild = action.guild;
    const user = action.user;
    const member = await guild.members.fetch(user.id).catch(() => null);

    if (!guild || !user || !member) return;

    const guildId = guild.id;
    const userId = user.id;

    // Check if user is in whitelist
    const isUserWhitelisted = await isInWhitelist(guildId, 'user', userId);
    if (isUserWhitelisted) {
      logger.info(`${icons.tick} [AutoMod] User ${user.tag} is whitelisted in ${guild.name}`);
      return;
    }

    // Check if user has whitelisted role
    const userRoles = member.roles.cache.map((r: any) => r.id);
    for (const roleId of userRoles) {
      const isRoleWhitelisted = await isInWhitelist(guildId, 'role', roleId);
      if (isRoleWhitelisted) {
        logger.info(
          `${icons.tick} [AutoMod] User ${user.tag} has whitelisted role in ${guild.name}`,
        );
        return;
      }
    }

    // User/role not whitelisted - punishment proceeds as normal
    logger.info(`${icons.shield} [AutoMod] Action executed on ${user.tag} in ${guild.name}`);
  } catch (error) {
    logger.error(`${icons.cross} [AutoMod] Error handling automod action:`, error);
  }
}
