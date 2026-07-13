import { useOutletContext, useParams } from 'react-router-dom';
import { Hash, LayoutDashboard, Shield, Users } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { DashboardGuild } from '@/lib/dashboardApi';
import { SITE } from '@/lib/site';

type OutletCtx = {
  guilds: DashboardGuild[];
  activeGuild?: DashboardGuild;
};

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
    },
    {
      label: 'Bot status',
      value: guild.botPresent ? 'Online' : 'Not invited',
      icon: Users,
    },
    {
      label: 'Channels',
      value: guild.botPresent ? 'Ready' : '—',
      icon: Hash,
    },
    {
      label: 'Dashboard',
      value: SITE.name,
      icon: LayoutDashboard,
    },
  ];

  return (
    <div className='px-4 py-8 sm:px-6'>
      <div className='mb-6 flex items-center gap-2'>
        <LayoutDashboard className='size-5 text-primary' />
        <h1 className='text-2xl font-bold tracking-tight'>Overview</h1>
      </div>

      <div className='mb-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4'>
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className='border-border/50 bg-card/70'>
              <CardContent className='flex items-center gap-3 pt-5'>
                <div className='flex size-10 items-center justify-center rounded-xl bg-primary/15 text-primary'>
                  <Icon className='size-5' />
                </div>
                <div>
                  <p className='text-xs text-muted-foreground'>{stat.label}</p>
                  <p className='text-lg font-semibold'>{stat.value}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className='border-border/50 bg-card/70'>
        <CardHeader>
          <div className='flex flex-wrap items-center gap-2'>
            <CardTitle className='text-base'>{guild.name}</CardTitle>
            {guild.botPresent ? (
              <Badge className='bg-primary/20 text-primary'>Aira present</Badge>
            ) : (
              <Badge variant='outline'>Invite required</Badge>
            )}
          </div>
          <CardDescription>
            {guild.botPresent
              ? 'Open Channels in the sidebar to browse text, voice, and categories. Only servers you can manage are listed.'
              : 'Invite Aira to this server to load channels and configure modules.'}
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
