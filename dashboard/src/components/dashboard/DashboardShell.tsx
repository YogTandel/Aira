import { NavLink, Outlet } from 'react-router-dom';
import {
  Hash,
  LayoutDashboard,
  Loader2,
  Settings2,
  Volume2,
} from 'lucide-react';

import { DashboardTopBar } from '@/components/dashboard/DashboardTopBar';
import { GuildRail } from '@/components/dashboard/GuildRail';
import type { DashboardGuild } from '@/lib/dashboardApi';
import { cn } from '@/lib/utils';

const NAV = [
  { to: '', label: 'Overview', end: true, icon: LayoutDashboard },
  { to: 'channels', label: 'Channels', end: false, icon: Hash },
  { to: 'settings', label: 'Settings', end: false, icon: Settings2 },
] as const;

export type DashboardOutletContext = {
  guilds: DashboardGuild[];
  loadingGuilds: boolean;
  activeGuild?: DashboardGuild;
};

export function DashboardShell({
  guilds,
  activeGuildId,
  guildName,
  loadingGuilds,
  outletContext,
}: {
  guilds: DashboardGuild[];
  activeGuildId?: string;
  guildName?: string;
  loadingGuilds?: boolean;
  outletContext: DashboardOutletContext;
}) {
  const base = activeGuildId ? `/dashboard/${activeGuildId}` : '/dashboard';

  return (
    <div className='flex h-svh flex-col overflow-hidden bg-[#09070e] text-foreground'>
      <DashboardTopBar />
      <div className='flex min-h-0 flex-1'>
        <GuildRail guilds={guilds} activeGuildId={activeGuildId} />

        {activeGuildId ? (
          <aside className='flex w-56 shrink-0 flex-col border-r border-border/40 bg-card/30'>
            <div className='border-b border-border/40 px-4 py-4'>
              <p className='text-[10px] font-semibold tracking-[0.2em] text-muted-foreground uppercase'>
                Manage Server
              </p>
              <p className='mt-1 truncate text-sm font-semibold'>{guildName || 'Server'}</p>
            </div>
            <nav className='flex flex-col gap-0.5 p-2'>
              <p className='px-2 py-1.5 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase'>
                General
              </p>
              {NAV.map((item) => {
                const Icon = item.icon;
                const to = item.to ? `${base}/${item.to}` : base;
                return (
                  <NavLink
                    key={item.label}
                    to={to}
                    end={item.end}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-muted-foreground transition',
                        'hover:bg-primary/10 hover:text-foreground',
                        isActive && 'bg-primary/20 text-foreground',
                      )
                    }
                  >
                    <Icon className='size-4 text-primary' />
                    {item.label}
                  </NavLink>
                );
              })}
            </nav>
            <div className='mt-auto border-t border-border/40 p-3 text-xs text-muted-foreground'>
              <div className='flex items-center gap-2 rounded-xl bg-primary/10 px-3 py-2'>
                <Volume2 className='size-3.5 text-primary' />
                Aira dashboard
              </div>
            </div>
          </aside>
        ) : null}

        <main className='min-w-0 flex-1 overflow-y-auto'>
          {loadingGuilds ? (
            <div className='flex h-full items-center justify-center gap-2 text-muted-foreground'>
              <Loader2 className='size-5 animate-spin text-primary' />
              Loading servers…
            </div>
          ) : (
            <Outlet context={outletContext} />
          )}
        </main>
      </div>
    </div>
  );
}
