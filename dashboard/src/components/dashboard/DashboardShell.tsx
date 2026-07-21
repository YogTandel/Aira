import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  Bot,
  ChevronRight,
  Gift,
  Hash,
  HandHeart,
  Layers,
  LayoutDashboard,
  ListChecks,
  Loader2,
  Mail,
  Server,
  Settings2,
  UserPlus,
  Users2,
  X,
} from 'lucide-react';

import { DashboardTopBar } from '@/components/dashboard/DashboardTopBar';
import type { DashboardGuild } from '@/lib/dashboardApi';
import { cn } from '@/lib/utils';
import airaLogo from '@/assets/Aira.png';

const GUILD_NAV: {
  group?: string;
  items: { to: string; label: string; icon: typeof LayoutDashboard; end?: boolean }[];
}[] = [
  { items: [{ to: '', label: 'Overview', end: true, icon: LayoutDashboard }] },
  {
    group: 'Engagement',
    items: [
      { to: 'welcome', label: 'Welcome', icon: HandHeart },
      { to: 'giveaways', label: 'Giveaways', icon: Gift },
      { to: 'suggestions', label: 'Suggestions', icon: Mail },
      { to: 'invites', label: 'Invites', icon: UserPlus },
    ],
  },
  {
    group: 'Roles',
    items: [
      { to: 'autorole', label: 'Autorole', icon: Users2 },
      { to: 'roles', label: 'Role Panels', icon: Layers },
    ],
  },
  {
    group: 'Utility',
    items: [
      { to: 'channels', label: 'Channels', icon: Hash },
      { to: 'counters', label: 'Counters', icon: ListChecks },
      { to: 'settings', label: 'Settings', icon: Settings2 },
    ],
  },
];

function guildInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
}

export type DashboardOutletContext = {
  guilds: DashboardGuild[];
  loadingGuilds: boolean;
  activeGuild?: DashboardGuild;
};

export function DashboardShell({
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
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    setIsSidebarOpen(false);
  }, [activeGuildId]);

  return (
    <div className='min-h-svh bg-[#020617] text-slate-200'>
      <div aria-hidden className='pointer-events-none fixed inset-0 z-0 overflow-hidden'>
        <div className='absolute top-[-10%] right-[-10%] size-[40%] animate-pulse rounded-full bg-red-500/5 blur-[120px]' />
        <div className='absolute bottom-[10%] left-[-5%] size-[30%] animate-pulse rounded-full bg-indigo-500/5 blur-[100px] [animation-delay:2s]' />
      </div>

      {isSidebarOpen && (
        <div
          className='fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden'
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      <aside
        className={cn(
          'glass fixed top-4 bottom-4 left-4 z-50 flex w-64 flex-col overflow-hidden rounded-[2.5rem] shadow-2xl shadow-black/40 transition-transform duration-500 ease-in-out lg:translate-x-0',
          isSidebarOpen ? 'translate-x-0' : '-translate-x-[110%]',
        )}
      >
        <div className='mt-4 flex h-16 shrink-0 items-center px-6'>
          <Link to='/dashboard' className='group flex items-center gap-3'>
            <img
              src={airaLogo}
              alt=''
              className='size-9 rounded-xl border border-white/10 shadow-lg shadow-primary/20 transition-transform group-hover:scale-110'
            />
            <div className='flex flex-col'>
              <h1 className='font-outfit text-lg leading-none font-bold tracking-tight text-white'>Aira</h1>
              <span className='mt-1 text-[9px] font-black tracking-[0.2em] text-red-500/80 uppercase'>
                Dashboard
              </span>
            </div>
          </Link>
          <button
            className='ml-auto p-2 text-slate-400 hover:text-white lg:hidden'
            onClick={() => setIsSidebarOpen(false)}
          >
            <X className='size-5' />
          </button>
        </div>

        <nav className='no-scrollbar relative z-10 mt-4 flex-1 space-y-6 overflow-y-auto px-4 pb-3'>
          {activeGuildId ? (
            <>
              <div className='flex items-center gap-3 rounded-2xl border border-white/5 bg-white/[0.02] px-3 py-2.5'>
                <div className='flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-800 text-xs font-semibold'>
                  {active?.iconUrl ? (
                    <img src={active.iconUrl} alt='' className='size-full object-cover' />
                  ) : (
                    guildInitials(guildName || 'Server')
                  )}
                </div>
                <div className='min-w-0'>
                  <p className='text-[10px] font-semibold tracking-[0.14em] text-slate-500 uppercase'>Managing</p>
                  <p className='truncate text-sm font-bold text-white'>{guildName || 'Server'}</p>
                </div>
              </div>

              {GUILD_NAV.map((section) => (
                <div key={section.group ?? 'root'} className='space-y-2'>
                  {section.group && (
                    <p className='mb-3 px-4 text-[10px] font-black tracking-[0.3em] text-slate-600 uppercase'>
                      {section.group}
                    </p>
                  )}
                  <div className='space-y-1'>
                    {section.items.map((item) => {
                      const Icon = item.icon;
                      const to = item.to ? `${base}/${item.to}` : base;
                      return (
                        <NavLink
                          key={item.label}
                          to={to}
                          end={item.end}
                          className={({ isActive }) =>
                            cn(
                              'group flex items-center gap-3 rounded-xl px-4 py-2.5 text-[13px] font-bold transition-all duration-300',
                              isActive
                                ? 'border border-red-500/20 bg-red-500/10 text-red-500 shadow-[0_0_20px_rgba(239,68,68,0.1)]'
                                : 'text-slate-400 hover:bg-white/[0.03] hover:text-slate-200',
                            )
                          }
                        >
                          {({ isActive }: { isActive: boolean }) => (
                            <>
                              <Icon
                                className={cn(
                                  'size-4 transition-all duration-300',
                                  isActive ? 'scale-110 text-red-500' : 'text-slate-600 group-hover:text-slate-400',
                                )}
                              />
                              {item.label}
                              {isActive && (
                                <div className='ml-auto size-1.5 animate-pulse rounded-full bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]' />
                              )}
                            </>
                          )}
                        </NavLink>
                      );
                    })}
                  </div>
                </div>
              ))}
            </>
          ) : (
            <div className='space-y-1'>
              <NavLink
                to='/dashboard'
                end
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-4 rounded-2xl px-4 py-3 text-[14px] font-bold transition-all duration-300',
                    isActive
                      ? 'border border-red-500/20 bg-red-500/10 text-red-500 shadow-[0_0_20px_rgba(239,68,68,0.1)]'
                      : 'text-slate-400 hover:bg-white/[0.03] hover:text-slate-200',
                  )
                }
              >
                <LayoutDashboard className='size-5' />
                Dashboard
                <ChevronRight className='ml-auto size-4 opacity-0 transition-opacity group-hover:opacity-30' />
              </NavLink>
            </div>
          )}
        </nav>

        {activeGuildId && (
          <div className='shrink-0 px-4 py-2'>
            <div className='mx-auto mb-2 h-px w-3/4 rounded-full bg-white/5' />
            <Link
              to='/dashboard'
              className='flex items-center gap-4 rounded-2xl px-4 py-3 text-[14px] font-bold text-slate-400 transition-all duration-300 hover:bg-white/[0.03] hover:text-slate-200'
            >
              <Server className='size-5 text-slate-600' />
              Back to Servers
            </Link>
          </div>
        )}

        <div className='glass-red shrink-0 border-t border-white/5 bg-red-500/[0.02] p-4'>
          <div className='flex items-center gap-3 rounded-2xl border border-white/[0.05] bg-white/[0.02] p-2'>
            <div className='flex size-9 items-center justify-center overflow-hidden rounded-full border border-red-500/20 bg-red-500/10 ring-1 ring-white/10'>
              <Bot className='size-5 text-red-500/60' />
            </div>
            <div className='overflow-hidden'>
              <p className='truncate font-outfit text-sm font-bold text-white'>Aira</p>
              <p className='truncate text-[10px] font-black tracking-widest text-red-500/60 uppercase'>
                Community bot
              </p>
            </div>
          </div>
        </div>
      </aside>

      <div className='relative z-10 flex min-h-svh flex-col lg:pl-[calc(16rem+2rem)]'>
        <DashboardTopBar onMenuClick={() => setIsSidebarOpen(true)} />

        <main className='relative z-10 flex-1 animate-in fade-in p-4 duration-700 lg:p-8'>
          <div className='mx-auto max-w-[1600px]'>
            {loadingGuilds ? (
              <div className='flex h-[60vh] items-center justify-center gap-2 text-muted-foreground'>
                <Loader2 className='size-5 animate-spin text-primary' />
                Loading servers…
              </div>
            ) : (
              <Outlet context={outletContext} />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}