import { Link, type LinkProps } from 'react-router-dom';
import { Plus } from 'lucide-react';

import airaLogo from '@/assets/Aira.png';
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
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
}

function RailButton({
  active,
  muted,
  className,
  children,
  ...props
}: LinkProps & { active?: boolean; muted?: boolean }) {
  return (
    <Link
      {...props}
      className={cn(
        'group relative flex size-11 items-center justify-center overflow-hidden',
        'rounded-[1.35rem] bg-[#1c1826] text-[11px] font-semibold tracking-wide text-foreground/80',
        'transition-all duration-200 ease-out',
        'hover:rounded-2xl hover:bg-primary/25 hover:text-foreground',
        active && 'rounded-2xl bg-primary text-primary-foreground hover:bg-primary',
        muted && !active && 'opacity-45 grayscale-[0.35] hover:opacity-90 hover:grayscale-0',
        className,
      )}
    >
      <span
        className={cn(
          'absolute -left-1.5 top-1/2 h-0 w-1 -translate-y-1/2 rounded-full bg-white',
          'transition-all duration-200',
          active ? 'h-8 opacity-100' : 'opacity-0 group-hover:h-4 group-hover:opacity-50',
        )}
      />
      {children}
    </Link>
  );
}

export function GuildRail({
  guilds,
  activeGuildId,
}: {
  guilds: DashboardGuild[];
  activeGuildId?: string;
}) {
  const withBot = guilds.filter((g) => g.botPresent);
  const withoutBot = guilds.filter((g) => !g.botPresent);

  return (
    <TooltipProvider delay={200}>
      <aside className='flex w-[76px] shrink-0 flex-col items-center gap-2.5 border-r border-white/5 bg-[#07050c] py-3'>
        <Tooltip>
          <TooltipTrigger
            render={
              <RailButton to='/dashboard' active={!activeGuildId} className='bg-primary/20' />
            }
          >
            <img src={airaLogo} alt='' className='size-7 rounded-full' />
          </TooltipTrigger>
          <TooltipContent side='right' sideOffset={10}>
            Server list
          </TooltipContent>
        </Tooltip>

        <div className='h-0.5 w-8 rounded-full bg-white/10' />

        <div className='flex min-h-0 flex-1 flex-col items-center gap-2.5 overflow-y-auto px-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'>
          {withBot.map((guild) => {
            const active = guild.id === activeGuildId;
            return (
              <Tooltip key={guild.id}>
                <TooltipTrigger
                  render={<RailButton to={`/dashboard/${guild.id}`} active={active} />}
                >
                  {guild.iconUrl ? (
                    <img src={guild.iconUrl} alt='' className='size-full object-cover' />
                  ) : (
                    <span className='px-1 text-center leading-tight'>
                      {guildInitials(guild.name)}
                    </span>
                  )}
                </TooltipTrigger>
                <TooltipContent side='right' sideOffset={10}>
                  {guild.name}
                </TooltipContent>
              </Tooltip>
            );
          })}

          {withBot.length > 0 && withoutBot.length > 0 && (
            <div className='my-0.5 h-0.5 w-8 rounded-full bg-white/10' />
          )}

          {withoutBot.map((guild) => {
            const active = guild.id === activeGuildId;
            return (
              <Tooltip key={guild.id}>
                <TooltipTrigger
                  render={
                    <RailButton to={`/dashboard/${guild.id}`} active={active} muted />
                  }
                >
                  {guild.iconUrl ? (
                    <img src={guild.iconUrl} alt='' className='size-full object-cover' />
                  ) : (
                    <span className='px-1 text-center leading-tight'>
                      {guildInitials(guild.name)}
                    </span>
                  )}
                </TooltipTrigger>
                <TooltipContent side='right' sideOffset={10}>
                  {guild.name} · invite Aira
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
                className={cn(
                  'mb-1 flex size-11 items-center justify-center rounded-[1.35rem]',
                  'bg-[#1c1826] text-primary transition-all duration-200',
                  'hover:rounded-2xl hover:bg-emerald-500/20 hover:text-emerald-300',
                )}
              />
            }
          >
            <Plus className='size-5' strokeWidth={2.25} />
          </TooltipTrigger>
          <TooltipContent side='right' sideOffset={10}>
            Invite Aira
          </TooltipContent>
        </Tooltip>
      </aside>
    </TooltipProvider>
  );
}
