import { icons } from '@/utils/icons';

export function buildSocialHelpContent(): string {
  return [
    `${icons.youtube} **Social commands**`,
    '',
    '**Embed fixing**',
    `> \`/socialembed help\` — how link fixing works`,
    `> \`/socialembed fix url:<link>\` — rewrite one URL`,
    `> \`/socialembed toggle\` — enable/disable auto-fix (Manage Server)`,
    '',
    '**Creator alerts** (use `find` to browse with profile pictures)',
    `> ${icons.youtube} \`/social youtube find\` — live, premieres, uploads & shorts`,
    `> ${icons.twitch} \`/social twitch find\` — Twitch live (rich embeds, offline updates)`,
    `> ${icons.kick} \`/social kicklive find\` — Kick live (rich embeds, offline updates)`,
    `> ${icons.x} \`/social x find\` — new tweets`,
    `> ${icons.instagram} \`/social instagram find\` — new posts`,
    '',
    '**Prefix** (no-prefix users)',
    `> \`socialembed\` · \`youtube list\` · \`twitch subscribe <user>\` · \`kicklive\` · \`x\` · \`instagram\``,
    `> \`/social youtube edit\` · \`/social twitch edit\` · \`/social kicklive edit\` — ping role, custom messages, cleanup`,
    '',
    `> Paste a social link in chat for automatic embed fixing.`,
  ].join('\n');
}
