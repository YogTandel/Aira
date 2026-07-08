import { PLATFORM_CONFIGS } from '@/commands/social/platformCommand';
import { getPlatformCommand } from '@/commands/social/getPlatformCommand';

const config = PLATFORM_CONFIGS.find((c) => c.platform === 'instagram')!;

const cmd = getPlatformCommand(config);
export const data = cmd.data;
export const execute = cmd.execute;
export const executePrefix = cmd.executePrefix;
export const autocomplete = cmd.autocomplete;
export const aliases = config.aliases;
