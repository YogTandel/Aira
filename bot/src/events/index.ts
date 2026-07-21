import { logger } from '@/utils/logger';
import kickHandler from '@/events/guild/kick';
import pruneHandler from '@/events/guild/prune';
import eventHandler from '@/events/guild/event';
import botAddHandler from '@/events/guild/botAdd';
import banAddHandler from '@/events/guild/banAdd';
import mentionHandler from '@/events/guild/mention';
import voiceMuteHandler from '@/events/guild/voiceMute';
import { handleTempVoiceLifecycle } from '@/tempvoice/lifecycle';
import banRemoveHandler from '@/events/guild/banRemove';
import roleCreateHandler from '@/events/guild/roleCreate';
import roleDeleteHandler from '@/events/guild/roleDelete';
import roleUpdateHandler from '@/events/guild/roleUpdate';
import roleMembersHandler from '@/events/guild/roleMembers';
import guildUpdateHandler from '@/events/guild/guildUpdate';
import channelDeleteHandler from '@/events/guild/channelDelete';
import webhookUpdateHandler from '@/events/guild/webhookUpdate';
import channelCreateHandler from '@/events/guild/channelCreate';
import channelUpdateHandler from '@/events/guild/channelUpdate';
import {
  emojiCreateHandler,
  emojiDeleteHandler,
  emojiUpdateHandler,
  stickerCreateHandler,
  stickerDeleteHandler,
  stickerUpdateHandler,
} from '@/events/guild/emojiSticker';
import {
  automodRuleCreateHandler,
  automodRuleDeleteHandler,
  automodRuleUpdateHandler,
} from '@/events/guild/automodRule';
import automodActionHandler from '@/events/guild/automodAction';
import messageDeleteHandler from '@/events/guild/messageDeleteHandler';
import messageDeleteBulkHandler from '@/events/guild/messageDeleteBulkHandler';
import { registerLoggerEvents } from '@/logger/register';
import { registerGreetingEvents } from '@/greeting/register';
import { registerAutoroleEvents } from '@/autorole/register';
import { registerInviteEvents } from '@/invites/register';
import { registerRoleReactionEvents } from '@/roles/register';
import { registerSuggestionEvents } from '@/suggestions/register';
import { registerRankEvents } from '@/rank/register';

export function registerEvents(client: any) {
  // CHANNEL
  client.on('channelDelete', channelDeleteHandler);
  client.on('channelCreate', channelCreateHandler);
  client.on('channelUpdate', channelUpdateHandler);

  // ROLE
  client.on('roleCreate', roleCreateHandler);
  client.on('roleDelete', roleDeleteHandler);
  client.on('roleUpdate', roleUpdateHandler);
  client.on('guildMemberUpdate', roleMembersHandler);

  // BAN / UNBAN
  client.on('guildBanAdd', banAddHandler);
  client.on('guildBanRemove', banRemoveHandler);

  // KICK
  client.on('guildMemberRemove', kickHandler);

  // BOT ADD
  client.on('guildMemberAdd', botAddHandler);

  // WEBHOOK
  client.on('webhooksUpdate', webhookUpdateHandler);

  // EMOJI / STICKER
  client.on('emojiCreate', emojiCreateHandler);
  client.on('emojiDelete', emojiDeleteHandler);
  client.on('emojiUpdate', emojiUpdateHandler);
  client.on('stickerCreate', stickerCreateHandler);
  client.on('stickerDelete', stickerDeleteHandler);
  client.on('stickerUpdate', stickerUpdateHandler);

  // AUTO-MODERATION RULES
  client.on('autoModerationRuleCreate', automodRuleCreateHandler);
  client.on('autoModerationRuleUpdate', automodRuleUpdateHandler);
  client.on('autoModerationRuleDelete', automodRuleDeleteHandler);

  // SERVER SETTINGS
  client.on('guildUpdate', guildUpdateHandler);

  // PRUNE
  client.on('guildAuditLogEntryCreate', async (entry: any, guild: any) => {
    if (!guild) return;
    if (entry.action === 21) {
      await pruneHandler(guild);
    }
  });

  // MENTION
  client.on('messageCreate', mentionHandler);

  // EVENTS
  client.on('guildScheduledEventCreate', eventHandler);
  client.on('guildScheduledEventDelete', eventHandler);
  client.on('guildScheduledEventUpdate', eventHandler);

  // AUTOMOD ACTION
  client.on('autoModerationActionExecution', automodActionHandler);

  // MESSAGE DELETE (SNIPE CACHE)
  client.on('messageDelete', messageDeleteHandler);
  client.on('messageDeleteBulk', messageDeleteBulkHandler);

  // VOICE MUTE
  client.on('voiceStateUpdate', voiceMuteHandler);
  client.on('voiceStateUpdate', handleTempVoiceLifecycle);

  registerLoggerEvents(client);
  registerGreetingEvents(client);
  registerAutoroleEvents(client);
  registerInviteEvents(client);
  registerRoleReactionEvents(client);
  registerSuggestionEvents(client);
  registerRankEvents(client);

  logger.info('✅ Antinuke events registered');
}
