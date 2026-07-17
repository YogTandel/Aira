import type { ReactNode } from 'react';

import type { GreetingMessageConfig } from '@/lib/dashboardApi';
import {
  GREETING_PREVIEW_SAMPLE,
  hasPreviewContent,
  isHexColor,
  parseGreetingPreviewText,
  resolvePreviewUrl,
  type GreetingPreviewContext,
} from '@/lib/greetingPreview';
import { cn } from '@/lib/utils';

function DiscordMessageShell({
  children,
  botName = 'Aira',
}: {
  children: ReactNode;
  botName?: string;
}) {
  return (
    <div className='rounded-2xl border border-white/8 bg-[#1e1f22] p-4'>
      <div className='mb-3 flex items-start gap-3'>
        <div className='flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/30 text-xs font-bold text-primary'>
          A
        </div>
        <div className='min-w-0 flex-1 pt-0.5'>
          <div className='mb-1 flex items-baseline gap-2'>
            <span className='text-sm font-semibold text-[#f2f3f5]'>{botName}</span>
            <span className='rounded bg-[#5865f2] px-1 py-0.5 text-[10px] font-medium text-white'>
              BOT
            </span>
            <span className='text-[11px] text-[#949ba4]'>Today at 12:00 PM</span>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}

function EmbedPreview({
  config,
  ctx,
}: {
  config: GreetingMessageConfig;
  ctx: GreetingPreviewContext;
}) {
  const content = parseGreetingPreviewText(config.content, ctx);
  const title = parseGreetingPreviewText(config.title, ctx);
  const description = parseGreetingPreviewText(config.description, ctx);
  const footer = parseGreetingPreviewText(config.footer, ctx);
  const thumbnail = resolvePreviewUrl(config.thumbnail, ctx);
  const image = resolvePreviewUrl(config.image, ctx);
  const color = isHexColor(config.color) ? config.color! : '#9b59b6';

  return (
    <>
      {content ? (
        <p className='mb-2 whitespace-pre-wrap text-[15px] leading-relaxed text-[#dbdee1]'>
          {content}
        </p>
      ) : null}
      <div
        className='max-w-[520px] overflow-hidden rounded-[4px] bg-[#2b2d31]'
        style={{ borderLeft: `4px solid ${color}` }}
      >
        <div className='relative p-3 pr-24'>
          <div className='mb-1 flex items-center gap-2'>
            <img
              src={GREETING_PREVIEW_SAMPLE.avatarUrl}
              alt=''
              className='size-6 rounded-full'
            />
            <span className='text-xs font-medium text-[#dbdee1]'>
              {GREETING_PREVIEW_SAMPLE.username}
            </span>
          </div>
          {title ? (
            <p className='mb-1 text-sm font-semibold text-[#f2f3f5]'>{title}</p>
          ) : null}
          {description ? (
            <p className='whitespace-pre-wrap text-sm leading-relaxed text-[#dbdee1]'>
              {description}
            </p>
          ) : null}
          {thumbnail ? (
            <img
              src={thumbnail}
              alt=''
              className='absolute top-3 right-3 size-16 rounded object-cover'
            />
          ) : null}
          {footer ? (
            <p className='mt-2 text-xs text-[#949ba4]'>{footer}</p>
          ) : (
            <p className='mt-2 text-[11px] text-[#949ba4]'>Today at 12:00 PM</p>
          )}
        </div>
        {image ? (
          <img src={image} alt='' className='max-h-48 w-full object-cover' />
        ) : null}
      </div>
    </>
  );
}

function ContainerPreview({
  config,
  ctx,
}: {
  config: GreetingMessageConfig;
  ctx: GreetingPreviewContext;
}) {
  const content = parseGreetingPreviewText(config.content, ctx);
  const title = parseGreetingPreviewText(config.title, ctx) || 'Welcome';
  const description =
    parseGreetingPreviewText(config.description, ctx) ||
    `Welcome to ${ctx.serverName}!`;
  const thumbnail = resolvePreviewUrl(config.thumbnail, ctx);
  const image = resolvePreviewUrl(config.image, ctx);

  return (
    <>
      {content ? (
        <p className='mb-2 whitespace-pre-wrap text-[15px] text-[#dbdee1]'>{content}</p>
      ) : null}
      <div className='max-w-[520px] overflow-hidden rounded-xl border border-white/10 bg-[#2b2d31]'>
        <div className='border-b border-white/8 px-4 py-3'>
          <p className='text-sm font-semibold text-[#f2f3f5]'>{title}</p>
        </div>
        <div className='flex gap-3 px-4 py-3'>
          <div className='min-w-0 flex-1'>
            <p className='whitespace-pre-wrap text-sm leading-relaxed text-[#dbdee1]'>
              {description}
            </p>
          </div>
          {thumbnail ? (
            <img src={thumbnail} alt='' className='size-14 shrink-0 rounded-lg object-cover' />
          ) : null}
        </div>
        {image ? (
          <img src={image} alt='' className='max-h-44 w-full border-t border-white/8 object-cover' />
        ) : null}
      </div>
    </>
  );
}

function SimplePreview({
  config,
  ctx,
}: {
  config: GreetingMessageConfig;
  ctx: GreetingPreviewContext;
}) {
  const content =
    parseGreetingPreviewText(config.content, ctx) ||
    `Welcome to ${ctx.serverName}!`;

  return (
    <p className='whitespace-pre-wrap text-[15px] leading-relaxed text-[#dbdee1]'>{content}</p>
  );
}

export function GreetingPreview({
  config,
  ctx,
  className,
}: {
  config: GreetingMessageConfig;
  ctx: GreetingPreviewContext;
  className?: string;
}) {
  const empty = !hasPreviewContent(config, ctx);

  return (
    <aside className={cn('space-y-3', className)}>
      <div>
        <h3 className='text-sm font-semibold'>Live preview</h3>
        <p className='text-xs text-muted-foreground'>
          Sample member · updates as you type
        </p>
      </div>

      <DiscordMessageShell>
        {empty ? (
          <p className='text-sm text-[#949ba4]'>
            Add a message to see the preview. Embed is recommended for welcome cards.
          </p>
        ) : config.type === 'embed' ? (
          <EmbedPreview config={config} ctx={ctx} />
        ) : config.type === 'container' ? (
          <ContainerPreview config={config} ctx={ctx} />
        ) : (
          <SimplePreview config={config} ctx={ctx} />
        )}
      </DiscordMessageShell>

      {config.type === 'embed' && (
        <p className='text-xs text-muted-foreground'>
          Discord embeds support color bars, thumbnails, images, and footers — great for welcomes.
        </p>
      )}
    </aside>
  );
}
