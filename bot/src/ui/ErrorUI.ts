import {
  ContainerBuilder,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  MessageFlags,
} from 'discord.js';
import { icons } from '@/utils/icons';

/**
 * Generic error UI for operation failures
 * Used for: failed operations, error states, general failures
 */
export function buildErrorUI(title: string, description?: string) {
  const builder = new ContainerBuilder().addSectionComponents(
    new SectionBuilder().addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`${icons.cross} **${title}**`),
      ...(description ? [new TextDisplayBuilder().setContent(`> ${description}`)] : []),
    ),
  );

  return builder;
}

/**
 * Export UI component with standard flags
 */
export function buildErrorReply(title: string, description?: string) {
  return {
    components: [buildErrorUI(title, description)],
    flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
  };
}

/**
 * Permission denied error UI
 */
export function buildUnauthorizedUI() {
  return buildErrorReply('Access Denied', 'You do not have permission to use this command');
}

/**
 * Validation/input error UI
 */
export function buildValidationErrorUI(title: string, details: string) {
  return buildErrorReply(title, details);
}
