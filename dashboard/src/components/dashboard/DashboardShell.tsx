import { NavLink, Outlet } from 'react-router-dom';
import { Hash, HandHeart, LayoutDashboard, Loader2, Settings2 } from 'lucide-react';

import { DashboardTopBar } from '@/components/dashboard/DashboardTopBar';
import { GuildRail } from '@/components/dashboard/GuildRail';
import type { DashboardGuild } from '@/lib/dashboardApi';
import { cn } from '@/lib/utils';

const NAV = [
  { to: '', label: 'Overview', end: true, icon: LayoutDashboard },
  { to: 'channels', label: 'Channels', end: false, icon: Hash },
  { to: 'welcome', label: 'Welcome', end: false, icon: HandHeart },
  { to: 'settings', label: 'Settings', end: false, icon: Settings2 },
] as const;

export type DashboardOutletContext = {
  guilds: DashboardGuild[];
  loadingGuilds: boolean;
  activeGuild?: DashboardGuild;
};

function guildInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
}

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
  const active = outletContext.activeGuild;

  return (
    <div className='flex h-svh flex-col overflow-hidden bg-[#08060d] text-foreground'>
      <div
        aria-hidden
        className='pointer-events-none fixed inset-0 -z-10'
        style={{
          background:
            'radial-gradient(ellipse 70% 45% at 15% -10%, oklch(0.45 0.18 300 / 0.28), transparent), radial-gradient(ellipse 50% 40% at 100% 100%, oklch(0.32 0.1 280 / 0.2), transparent)',
        }}
      />
      <DashboardTopBar />
      <div className='flex min-h-0 flex-1'>
        <GuildRail guilds={guilds} activeGuildId={activeGuildId} />

        {activeGuildId ? (
          <aside className='flex w-[240px] shrink-0 flex-col border-r border-white/5 bg-[#0c0a12]/90'>
            <div className='flex items-center gap-3 border-b border-white/5 px-4 py-4'>
              <div className='flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#1c1826] text-xs font-semibold'>
                {active?.iconUrl ? (
                  <img src={active.iconUrl} alt='' className='size-full object-cover' />
                ) : (
                  guildInitials(guildName || 'Server')
                )}
              </div>
              <div className='min-w-0'>
                <p className='text-[10px] font-semibold tracking-[0.18em] text-muted-foreground uppercase'>
                  Manage Server
                </p>
                <p className='truncate text-sm font-semibold'>{guildName || 'Server'}</p>
              </div>
            </div>

            <nav className='flex flex-col gap-1 p-3'>
              <p className='px-2.5 pb-1 pt-1 text-[10px] font-semibold tracking-[0.16em] text-muted-foreground/80 uppercase'>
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
                        'flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-muted-foreground transition',
                        'hover:bg-white/5 hover:text-foreground',
                        isActive &&
                          'bg-primary/20 font-medium text-foreground shadow-[inset_0_0_0_1px] shadow-primary/25',
                      )
                    }
                  >
                    <Icon className='size-4 text-primary' />
                    {item.label}
                  </NavLink>
                );
              })}
            </nav>

            {active && (
              <div className='mt-auto border-t border-white/5 p-3'>
                <div
                  className={cn(
                    'rounded-xl px-3 py-2.5 text-xs',
                    active.botPresent
                      ? 'bg-emerald-500/10 text-emerald-300'
                      : 'bg-amber-500/10 text-amber-200',
                  )}
                >
                  {active.botPresent ? 'Aira is in this server' : 'Aira is not invited yet'}
                </div>
              </div>
            )}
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
