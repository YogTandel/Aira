import { Link, useOutletContext, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { Bot, LayoutGrid, Loader2, LogIn, Shield } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/context/AuthContext';
import { discordLoginUrl, type DashboardGuild } from '@/lib/dashboardApi';
import { SITE } from '@/lib/site';
import { cn } from '@/lib/utils';

type OutletCtx = {
  guilds: DashboardGuild[];
  loadingGuilds: boolean;
};

function guildInitials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
}

export function DashboardHomePage() {
  const { user, loading } = useAuth();
  const [params] = useSearchParams();
  const error = params.get('error');
  const ctx = useOutletContext<OutletCtx | undefined>();
  const guilds = ctx?.guilds ?? [];
  const loadingGuilds = ctx?.loadingGuilds ?? false;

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
      <div className='mx-auto flex max-w-lg flex-col items-center px-6 py-20 text-center'>
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className='space-y-6'
        >
          <Badge variant='outline' className='border-primary/40 text-primary'>
            Dashboard
          </Badge>
          <h1 className='text-3xl font-bold tracking-tight sm:text-4xl'>
            Manage {SITE.name} for your servers
          </h1>
          <p className='text-muted-foreground'>
            Log in with Discord to see every server where you have{' '}
            <span className='text-foreground'>Manage Server</span> or Administrator.
          </p>
          {error && (
            <p className='rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive'>
              {error}
            </p>
          )}
          <Button
            size='lg'
            className='rounded-full bg-[#5865F2] text-white hover:bg-[#4752C4]'
            render={<a href={discordLoginUrl()} />}
          >
            <LogIn data-icon='inline-start' />
            Login with Discord
          </Button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className='mx-auto max-w-5xl px-4 py-8 sm:px-6'>
      <div className='mb-8 flex flex-wrap items-end justify-between gap-3'>
        <div>
          <div className='mb-2 flex items-center gap-2 text-primary'>
            <LayoutGrid className='size-5' />
            <h1 className='text-2xl font-bold tracking-tight'>Select a server</h1>
          </div>
          <p className='text-sm text-muted-foreground'>
            Showing servers you can manage. Channel listing requires Aira in the server.
          </p>
        </div>
        <Badge variant='outline' className='border-primary/30'>
          {guilds.length} server{guilds.length === 1 ? '' : 's'}
        </Badge>
      </div>

      {loadingGuilds && (
        <div className='flex items-center gap-2 text-muted-foreground'>
          <Loader2 className='size-4 animate-spin text-primary' />
          Loading your servers…
        </div>
      )}

      {!loadingGuilds && guilds.length === 0 && (
        <Card className='border-border/50 bg-card/60'>
          <CardHeader>
            <CardTitle className='text-base'>No manageable servers</CardTitle>
            <CardDescription>
              You need the Manage Server permission (or Administrator) in a Discord server to
              configure Aira.
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-3'>
        {guilds.map((guild, i) => (
          <motion.div
            key={guild.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.03 }}
          >
            <Link
              to={`/dashboard/${guild.id}`}
              className={cn(
                'flex items-center gap-3 rounded-2xl border border-border/50 bg-card/70 p-4',
                'transition hover:border-primary/40 hover:bg-primary/5',
              )}
            >
              <div className='flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-secondary text-sm font-semibold'>
                {guild.iconUrl ? (
                  <img src={guild.iconUrl} alt='' className='size-full object-cover' />
                ) : (
                  guildInitials(guild.name)
                )}
              </div>
              <div className='min-w-0 flex-1'>
                <p className='truncate font-medium'>{guild.name}</p>
                <p className='mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground'>
                  {guild.botPresent ? (
                    <>
                      <Bot className='size-3 text-primary' />
                      Aira joined
                    </>
                  ) : (
                    <>
                      <Shield className='size-3' />
                      Invite Aira to manage
                    </>
                  )}
                  {guild.owner ? ' · Owner' : ''}
                </p>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
