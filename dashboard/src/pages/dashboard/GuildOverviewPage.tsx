import { Link, useParams } from 'react-router-dom';
import { Gift, Hash, LayoutDashboard, Mail, Settings2, Shield, UserPlus, Users2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { GuildHero } from '@/components/dashboard/GuildHero';
import { MetricCard } from '@/components/dashboard/MetricCard';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { useDashboardOutletContext } from '@/lib/useDashboardOutletContext';

export function GuildOverviewPage() {
  const { guildId } = useParams();
  const ctx = useDashboardOutletContext();
  const guild = ctx?.activeGuild || ctx?.guilds.find((g) => g.id === guildId);

  if (!guild) {
    return (
      <div className='p-8 text-sm text-muted-foreground'>
        Server not found in your manageable list.
      </div>
    );
  }

  const stats = [
    {
      name: 'Permission',
      value: guild.owner ? 'Owner' : 'Manage Server',
      icon: Shield,
    },
    {
      name: 'Bot status',
      value: guild.botPresent ? 'Joined' : 'Missing',
      icon: Users2,
    },
    {
      name: 'Channels',
      value: guild.botPresent ? 'Available' : 'Locked',
      icon: Hash,
    },
    {
      name: 'Modules',
      value: guild.botPresent ? 'Configure' : 'Locked',
      icon: Settings2,
    },
  ];

  const modules = [
    { to: 'welcome', label: 'Welcome', icon: LayoutDashboard, description: 'Join & leave messages' },
    { to: 'giveaways', label: 'Giveaways', icon: Gift, description: 'Active community giveaways' },
    { to: 'suggestions', label: 'Suggestions', icon: Mail, description: 'Feedback channel setup' },
    { to: 'invites', label: 'Invites', icon: UserPlus, description: 'Invite leaderboard' },
    { to: 'autorole', label: 'Autorole', icon: Users2, description: 'Roles on join' },
    { to: 'settings', label: 'Settings', icon: Settings2, description: 'Prefix, logger, antinuke' },
  ];

  return (
    <div>
      <PageHeader title='Overview' description={`Manage ${guild.name}`} icon={LayoutDashboard} />

      <GuildHero
        id={guild.id}
        name={guild.name}
        iconUrl={guild.iconUrl}
        botPresent={guild.botPresent}
        owner={guild.owner}
      />

      <div className='mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
        {stats.map((stat) => (
          <MetricCard key={stat.name} name={stat.name} value={stat.value} icon={stat.icon} />
        ))}
      </div>

      <div className='rounded-3xl border border-slate-800 bg-[#141B2D] p-6 sm:p-8'>
        <h2 className='font-outfit text-lg font-bold text-white'>Modules</h2>
        <p className='mt-2 max-w-2xl text-sm text-muted-foreground'>
          {guild.botPresent
            ? 'Jump into any module below to configure it for this server.'
            : 'Invite Aira to this server first. After that, modules unlock automatically.'}
        </p>

        {guild.botPresent ? (
          <div className='mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3'>
            {modules.map((mod) => {
              const Icon = mod.icon;
              return (
                <Button
                  key={mod.to}
                  variant='secondary'
                  className='h-auto justify-start gap-3 rounded-2xl border border-slate-800 bg-slate-900/40 px-4 py-3.5 text-left hover:border-primary/40'
                  render={<Link to={`/dashboard/${guild.id}/${mod.to}`} />}
                >
                  <span className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary'>
                    <Icon className='size-4' />
                  </span>
                  <span className='min-w-0'>
                    <span className='block text-sm font-semibold text-white'>{mod.label}</span>
                    <span className='block truncate text-xs text-muted-foreground'>{mod.description}</span>
                  </span>
                </Button>
              );
            })}
          </div>
        ) : null}
      </div>
    </div>
  );
}
