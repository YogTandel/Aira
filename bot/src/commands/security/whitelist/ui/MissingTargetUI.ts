import { icons } from '@/utils/icons';
import { EmbedBuilder } from 'discord.js';

export function buildMissingTargetUI(user: any) {
  return {
    embeds: [
      new EmbedBuilder()
        .setTitle(`${icons.cross} Missing Target`)
        .setDescription(
          'You must provide a **user or role** to continue.\n\n' +
            '- `/whitelist add user:@user`\n' +
            '- `/whitelist add role:@role`\n\n' +
            'Or mention in prefix:\n' +
            '`wl @user` / `wl @role`',
        )
        .setColor('#ef4444')
        .setFooter({
          text: `Requested by ${user.username}`,
          iconURL: user.displayAvatarURL(),
        })
        .setTimestamp(),
    ],
  };
}
