import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';

export function tvSuccess(message: string) {
  return buildSimpleReply(`${icons.tick} ${message}`, true);
}

export function tvError(message: string) {
  return buildSimpleReply(`${icons.cross} ${message}`, true);
}

export function tvInfo(message: string) {
  return buildSimpleReply(`${icons.info} ${message}`, true);
}
