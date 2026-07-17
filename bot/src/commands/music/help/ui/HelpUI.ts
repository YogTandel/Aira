import { icons } from '@/utils/icons';
import { buildMusicAliasHelpLines } from '@/commands/music/aliases';
import { MUSIC_THEMES } from '@/music/themes';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildMusicHelpUI(client: any, guild: any, user: any, prefix: string) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });
  const themes = MUSIC_THEMES.join(', ');

  return (
    new ContainerBuilder()

      .addSectionComponents(
        new SectionBuilder()
          .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
              [
                `**- ${icons.music} Music**`,
                `> Play songs, manage the queue, and control playback from commands or the music panel.`,
                `> Join a voice channel, then use \`/play\` or type in the panel channel.`,
              ].join('\n'),
            ),
          )
          .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
      )

      .addSeparatorComponents()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**- ${icons.others} Playback**`,
            `> \`/play <query>\` → Play a song, URL, or playlist`,
            `> \`/pause\` · \`/resume\` → Pause or resume playback`,
            `> \`/skip\` → Skip the current track`,
            `> \`/stop\` → Stop and clear the queue`,
            `> \`/clearqueue\` → Clear upcoming tracks (keeps now playing)`,
            `> \`/queue\` → View the upcoming tracks`,
            `> \`/nowplaying\` → Show the current track card`,
            `> \`/volume <1-150>\` → Set playback volume (default 100)`,
            `> \`/loop <none|track|queue>\` → Loop mode`,
            `> \`/autoplay <on|off>\` → Auto-play related songs when the queue ends`,
          ].join('\n'),
        ),
      )

      .addSeparatorComponents()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**- ${icons.voice} Voice**`,
            `> \`/join\` → Join your voice channel`,
            `> \`/leave\` → Disconnect from voice`,
            `> \`/247 [on|off]\` → Stay in VC when the queue ends (24/7 mode)`,
            `> \`/filter <effect>\` → Bassboost, nightcore, vaporwave, 8D, karaoke, slowmode`,
            `> \`/playlist create <name>\` → Create your playlist`,
            `> \`/playlist view [name]\` → List playlists or view tracks`,
            `> \`/playlist play <name>\` → Queue your saved playlist`,
          ].join('\n'),
        ),
      )

      .addSeparatorComponents()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**- ${icons.paintbrush} Panel & theme**`,
            `> \`/music setup [category]\` → Single-card panel in #aira-music (admin)`,
            `> \`/music fleet setup\` → Multi-bot fleet cards — needs workers invited (admin)`,
            `> \`/music fleet invite\` → Get invite links for Player 1–3 worker bots`,
            `> \`/music listbots\` → Fleet player status and invite links`,
            `> \`/music reset\` → Reset the music panel (admin)`,
            `> \`/music theme [theme] [light|dark] [preview]\` → Card theme (${themes})`,
            `> \`/music help\` → Show this menu`,
          ].join('\n'),
        ),
      )

      .addSeparatorComponents()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**- ${icons.info} Panel controls**`,
            `> Use buttons on the now-playing card: pause, skip, loop, shuffle, queue, favorite, playlist, and volume.`,
            `> Type a song name or link in the panel channel to queue without a command.`,
          ].join('\n'),
        ),
      )

      .addSeparatorComponents()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**- ${icons.info} Prefix aliases**`,
            `> Shortcuts work with your prefix (\`${prefix}\`) — e.g. \`${prefix}p never gonna give you up\` = \`${prefix}play\``,
            ...buildMusicAliasHelpLines(prefix),
            `> \`${prefix}mus help\` → same as \`${prefix}music help\``,
          ].join('\n'),
        ),
      )

      .addSeparatorComponents()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**- ${icons.info} Notes**`,
            `> You must be in the same voice channel as the bot to control playback.`,
          ].join('\n'),
        ),
      )

      .addSeparatorComponents()
      .addTextDisplayComponents(new TextDisplayBuilder().setContent(`Requested by ${user}`))
  );
}
