import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import type { DashboardGuild } from '@/lib/dashboardApi';
import { botInviteUrl } from '@/lib/site';
import { cn } from '@/lib/utils';

function guildInitials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
}

export function GuildRail({
  guilds,
  activeGuildId,
}: {
  guilds: DashboardGuild[];
  activeGuildId?: string;
}) {
  return (
    <TooltipProvider>
      <aside className='flex w-[72px] shrink-0 flex-col items-center gap-2 border-r border-border/40 bg-[#0c0a10]/py-3'>
        <Tooltip>
          <TooltipTrigger
            render={
              <Link
                to='/dashboard'
                className={cn(
                  'flex size-12 items-center justify-center rounded-2xl bg-primary/20 text-xs font-bold text-primary',
                  'ring-1 ring-primary/30 transition hover:rounded-xl hover:bg-primary/30',
                  !activeGuildId && 'rounded-xl bg-primary text-primary-foreground',
                )}
              />
            }
          >
            All
          </TooltipTrigger>
          <TooltipContent side='right'>All servers</TooltipContent>
        </Tooltip>

        <div className='h-px w-8 bg-border/60' />

        <div className='flex flex-1 flex-col items-center gap-2 overflow-y-auto px-2 pb-2'>
          {guilds.map((guild) => {
            const active = guild.id === activeGuildId;
            return (
              <Tooltip key={guild.id}>
                <TooltipTrigger
                  render={
                    <Link
                      to={`/dashboard/${guild.id}`}
                      className={cn(
                        'relative flex size-12 items-center justify-center overflow-hidden rounded-2xl',
                        'bg-secondary text-xs font-semibold transition hover:rounded-xl',
                        active && 'rounded-xl ring-2 ring-primary',
                        !guild.botPresent && 'opacity-55',
                      )}
                    />
                  }
                >
                  {guild.iconUrl ? (
                    <img src={guild.iconUrl} alt='' className='size-full object-cover' />
                  ) : (
                    guildInitials(guild.name)
                  )}
                </TooltipTrigger>
                <TooltipContent side='right'>
                  {guild.name}
                  {!guild.botPresent ? ' · invite Aira' : ''}
                </TooltipContent>
              </Tooltip>
            );
          })}
        </div>

        <Tooltip>
          <TooltipTrigger
            render={
              <a
                href={botInviteUrl()}
                target='_blank'
                rel='noreferrer'
                className='mb-1 flex size-12 items-center justify-center rounded-2xl bg-secondary text-primary transition hover:rounded-xl hover:bg-primary/20'
              />
            }
          >
            <Plus className='size-5' />
          </TooltipTrigger>
          <TooltipContent side='right'>Invite Aira</TooltipContent>
        </Tooltip>
      </aside>
    </TooltipProvider>
  );
}
