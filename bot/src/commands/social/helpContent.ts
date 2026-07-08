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
    '**Creator alerts** (type a name to search · subscribe · list · unsubscribe · test)',
    `> ${icons.youtube} \`/youtube\` — YouTube uploads & live`,
    `> ${icons.twitch} \`/twitch\` — Twitch live`,
    `> ${icons.kick} \`/kicklive\` — Kick live`,
    `> ${icons.x} \`/x\` — new tweets`,
    `> ${icons.instagram} \`/instagram\` — new posts`,
    '',
    '**Prefix** (no-prefix users)',
    `> \`socialembed\` · \`youtube list\` · \`twitch subscribe <user>\` · \`kicklive\` · \`x\` · \`instagram\``,
    '',
    `> Paste a social link in chat for automatic embed fixing.`,
  ].join('\n');
}
