import { Link, useOutletContext, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { Hash, LayoutDashboard, Settings2, Shield, Users } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { DashboardGuild } from '@/lib/dashboardApi';
import { botInviteUrl } from '@/lib/site';
import { cn } from '@/lib/utils';

type OutletCtx = {
  guilds: DashboardGuild[];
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

export function GuildOverviewPage() {
  const { guildId } = useParams();
  const ctx = useOutletContext<OutletCtx>();
  const guild = ctx.activeGuild || ctx.guilds.find((g) => g.id === guildId);

  if (!guild) {
    return (
      <div className='p-8 text-sm text-muted-foreground'>
        Server not found in your manageable list.
      </div>
    );
  }

  const stats = [
    {
      label: 'Permission',
      value: guild.owner ? 'Owner' : 'Manage Server',
      icon: Shield,
      tone: 'text-primary',
    },
    {
      label: 'Bot status',
      value: guild.botPresent ? 'Joined' : 'Missing',
      icon: Users,
      tone: guild.botPresent ? 'text-emerald-400' : 'text-amber-300',
    },
    {
      label: 'Channels',
      value: guild.botPresent ? 'Available' : 'Locked',
      icon: Hash,
      tone: 'text-sky-300',
    },
    {
      label: 'Modules',
      value: guild.botPresent ? 'Configure' : 'Locked',
      icon: Settings2,
      tone: 'text-violet-300',
      link: guild.botPresent ? `/dashboard/${guild.id}/settings` : undefined,
    },
  ];

  return (
    <div className='px-4 py-8 sm:px-8'>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className='mb-8 flex flex-wrap items-center gap-4'
      >
        <div className='flex size-16 items-center justify-center overflow-hidden rounded-2xl bg-[#1c1826] text-lg font-semibold ring-1 ring-white/10'>
          {guild.iconUrl ? (
            <img src={guild.iconUrl} alt='' className='size-full object-cover' />
          ) : (
            guildInitials(guild.name)
          )}
        </div>
        <div className='min-w-0 flex-1'>
          <div className='mb-1 flex items-center gap-2 text-primary'>
            <LayoutDashboard className='size-4' />
            <p className='text-xs font-semibold tracking-[0.18em] uppercase'>Overview</p>
          </div>
          <h1 className='truncate text-3xl font-bold tracking-tight'>{guild.name}</h1>
          <div className='mt-2 flex flex-wrap gap-2'>
            {guild.botPresent ? (
              <Badge className='bg-emerald-500/15 text-emerald-300'>Aira present</Badge>
            ) : (
              <Badge className='bg-amber-500/15 text-amber-200'>Invite required</Badge>
            )}
            {guild.owner && <Badge variant='outline'>Owner</Badge>}
          </div>
        </div>
        {!guild.botPresent && (
          <Button
            className='rounded-full'
            render={<a href={botInviteUrl(guild.id)} target='_blank' rel='noreferrer' />}
          >
            Invite Aira
          </Button>
        )}
      </motion.div>

      <div className='mb-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4'>
        {stats.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 + i * 0.04 }}
              className='rounded-3xl border border-white/8 bg-white/3 p-4'
            >
              <div className='flex items-center gap-3'>
                <div
                  className={cn(
                    'flex size-10 items-center justify-center rounded-2xl bg-white/5',
                    stat.tone,
                  )}
                >
                  <Icon className='size-5' />
                </div>
                <div>
                  <p className='text-xs text-muted-foreground'>{stat.label}</p>
                  {stat.link ? (
                    <Link to={stat.link} className='text-lg font-semibold hover:text-primary'>
                      {stat.value}
                    </Link>
                  ) : (
                    <p className='text-lg font-semibold'>{stat.value}</p>
                  )}
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className='rounded-3xl border border-white/8 bg-white/3 p-6'>
        <h2 className='text-base font-semibold'>Next steps</h2>
        <p className='mt-2 max-w-2xl text-sm text-muted-foreground'>
          {guild.botPresent
            ? 'Browse Channels in the sidebar, configure Welcome messages, or open Settings for prefix, logging, and antinuke.'
            : 'Invite Aira to this server first. After that, channels and configuration unlock automatically.'}
        </p>
        {guild.botPresent && (
          <div className='mt-4 flex flex-wrap gap-2'>
            <Button
              className='rounded-full'
              variant='outline'
              render={<Link to={`/dashboard/${guild.id}/channels`} />}
            >
              Open channels
            </Button>
            <Button className='rounded-full' render={<Link to={`/dashboard/${guild.id}/welcome`} />}>
              Welcome setup
            </Button>
            <Button className='rounded-full' render={<Link to={`/dashboard/${guild.id}/settings`} />}>
              Open settings
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
