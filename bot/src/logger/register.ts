import { logger } from '@/utils/logger';
import {
  handleLoggerBanAdd,
  handleLoggerBanRemove,
  handleLoggerChannelCreate,
  handleLoggerChannelDelete,
  handleLoggerGuildUpdate,
  handleLoggerMemberAdd,
  handleLoggerMemberRemove,
  handleLoggerMemberUpdate,
  handleLoggerMessageDelete,
  handleLoggerMessageDeleteBulk,
  handleLoggerMessageUpdate,
  handleLoggerRoleCreate,
  handleLoggerRoleDelete,
  handleLoggerRoleUpdate,
  handleLoggerVoiceState,
} from '@/logger/listeners';
import { handleLoggerAuditLogEntry } from '@/logger/moderation';

export function registerLoggerEvents(client: any) {
  client.on('messageDelete', handleLoggerMessageDelete);
  client.on('messageDeleteBulk', handleLoggerMessageDeleteBulk);
  client.on('messageUpdate', handleLoggerMessageUpdate);
  client.on('voiceStateUpdate', handleLoggerVoiceState);
  client.on('guildMemberAdd', handleLoggerMemberAdd);
  client.on('guildMemberRemove', handleLoggerMemberRemove);
  client.on('guildMemberUpdate', handleLoggerMemberUpdate);
  client.on('guildBanAdd', handleLoggerBanAdd);
  client.on('guildBanRemove', handleLoggerBanRemove);
  client.on('channelCreate', handleLoggerChannelCreate);
  client.on('channelDelete', handleLoggerChannelDelete);
  client.on('roleCreate', handleLoggerRoleCreate);
  client.on('roleDelete', handleLoggerRoleDelete);
  client.on('roleUpdate', handleLoggerRoleUpdate);
  client.on('guildUpdate', handleLoggerGuildUpdate);
  client.on('guildAuditLogEntryCreate', handleLoggerAuditLogEntry);

  logger.info('✅ Logger events registered');
}
