import { logger } from '@/utils/logger';

export async function handlePrefix(message: any, commands: any) {
  if (message.author.bot) return;

  const prefix = process.env.PREFIX!;
  if (!message.content.startsWith(prefix)) return;

  const args = message.content.slice(prefix.length).trim().split(/ +/);
  const name = args.shift()?.toLowerCase();

  const command = commands.get(name);
  if (!command) return;

  try {
    await command.executePrefix(message, args);
    logger.info(`Prefix command: ${name}`);
  } catch (err) {
    logger.error(`Error in prefix: ${name}`);
    console.error(err);
  }
}
