import { useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { LayoutGrid, LogIn, Loader2, Shield } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { ServerCard } from '@/components/dashboard/ServerCard';
import { useAuth } from '@/context/AuthContext';
import { discordLoginUrl, type DashboardGuild } from '@/lib/dashboardApi';
import { SITE } from '@/lib/site';
import { useDashboardOutletContext } from '@/lib/useDashboardOutletContext';

export function DashboardHomePage() {
  const { user, loading } = useAuth();
  const [params] = useSearchParams();
  const error = params.get('error');
  const ctx = useDashboardOutletContext();
  const guilds: DashboardGuild[] = ctx?.guilds ?? [];
  const loadingGuilds = ctx?.loadingGuilds ?? false;
  const ready = guilds.filter((g) => g.botPresent);
  const inviteNeeded = guilds.filter((g) => !g.botPresent);

  if (loading) {
    return (
      <div className='flex h-full items-center justify-center gap-2 text-muted-foreground'>
        <Loader2 className='size-5 animate-spin text-primary' />
        Checking session…
      </div>
    );
  }

  if (!user) {
    return (
      <div className='mx-auto flex max-w-lg flex-col items-center px-6 py-24 text-center'>
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className='space-y-6'>
          <Badge variant='outline' className='border-primary/40 text-primary'>
            Dashboard
          </Badge>
          <h1 className='font-outfit text-3xl font-black tracking-tight text-white sm:text-4xl'>
            Manage {SITE.name} for your servers
          </h1>
          <p className='text-muted-foreground'>
            Log in with Discord to see every server where you have Manage Server or Administrator.
          </p>
          {error && (
            <p className='rounded-2xl border border-destructive/35 bg-destructive/10 px-4 py-3 text-left text-sm text-destructive'>
              {error}
            </p>
          )}
          <Button size='lg' className='rounded-full bg-[#5865F2] text-white hover:bg-[#4752C4]' render={<a href={discordLoginUrl()} />}>
            <LogIn data-icon='inline-start' />
            Login with Discord
          </Button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className='mx-auto max-w-6xl'>
      <PageHeader
        title='Choose a server'
        description='Only servers you can manage are listed. Invite Aira to unlock every module.'
        icon={LayoutGrid}
      >
        <Badge variant='outline' className='border-emerald-500/30 text-emerald-300'>
          {ready.length} ready
        </Badge>
        <Badge variant='outline' className='border-white/15'>
          {guilds.length} total
        </Badge>
      </PageHeader>

      {loadingGuilds && (
        <div className='flex items-center gap-2 text-muted-foreground'>
          <Loader2 className='size-4 animate-spin text-primary' />
          Loading your servers…
        </div>
      )}

      {!loadingGuilds && guilds.length === 0 && (
        <div className='rounded-[2.5rem] border border-slate-800 bg-[#141B2D] px-6 py-10 text-center'>
          <Shield className='mx-auto mb-3 size-8 text-primary' />
          <h2 className='font-outfit text-lg font-semibold text-white'>No manageable servers</h2>
          <p className='mx-auto mt-2 max-w-md text-sm text-muted-foreground'>
            You need Manage Server or Administrator in a Discord server to configure Aira.
          </p>
        </div>
      )}

      {ready.length > 0 && (
        <section className='mb-10'>
          <h2 className='mb-4 text-xs font-black tracking-[0.16em] text-slate-500 uppercase'>
            Ready to configure
          </h2>
          <div className='grid gap-5 sm:grid-cols-2 lg:grid-cols-3'>
            {ready.map((guild, i) => (
              <motion.div
                key={guild.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
              >
                <ServerCard
                  id={guild.id}
                  name={guild.name}
                  iconUrl={guild.iconUrl}
                  owner={guild.owner}
                  isActive
                />
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {inviteNeeded.length > 0 && (
        <section>
          <h2 className='mb-4 text-xs font-black tracking-[0.16em] text-slate-500 uppercase'>
            Invite Aira first
          </h2>
          <div className='grid gap-5 sm:grid-cols-2 lg:grid-cols-3'>
            {inviteNeeded.map((guild, i) => (
              <motion.div
                key={guild.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
              >
                <ServerCard
                  id={guild.id}
                  name={guild.name}
                  iconUrl={guild.iconUrl}
                  owner={guild.owner}
                  isActive={false}
                />
              </motion.div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
