import type { PlatformConfig } from '@/commands/social/platformCommand';
import { buildPlatformCommand } from '@/commands/social/platformCommand';

const cache = new Map<string, ReturnType<typeof buildPlatformCommand>>();

export function getPlatformCommand(config: PlatformConfig) {
  const existing = cache.get(config.commandName);
  if (existing) return existing;
  const built = buildPlatformCommand(config);
  cache.set(config.commandName, built);
  return built;
}
