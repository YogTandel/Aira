import { Link, useOutletContext, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, Bot, LayoutGrid, Loader2, LogIn, Shield } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
    .filter(Boolean)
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
        <motion.div
          initial={{ opacity: 0, y: 14 }}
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
            Log in with Discord to see every server where you have Manage Server or Administrator.
          </p>
          {error && (
            <p className='rounded-2xl border border-destructive/35 bg-destructive/10 px-4 py-3 text-left text-sm text-destructive'>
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
    <div className='mx-auto max-w-5xl px-4 py-8 sm:px-8 sm:py-10'>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className='mb-8 flex flex-wrap items-end justify-between gap-4'
      >
        <div>
          <div className='mb-2 flex items-center gap-2 text-primary'>
            <LayoutGrid className='size-5' />
            <p className='text-xs font-semibold tracking-[0.2em] uppercase'>Servers</p>
          </div>
          <h1 className='text-3xl font-bold tracking-tight'>Choose a server</h1>
          <p className='mt-2 max-w-xl text-sm text-muted-foreground'>
            Only servers you can manage are listed. Invite Aira to unlock channels and modules.
          </p>
        </div>
        <div className='flex gap-2'>
          <Badge variant='outline' className='border-emerald-500/30 text-emerald-300'>
            {ready.length} ready
          </Badge>
          <Badge variant='outline' className='border-white/15'>
            {guilds.length} total
          </Badge>
        </div>
      </motion.div>

      {loadingGuilds && (
        <div className='flex items-center gap-2 text-muted-foreground'>
          <Loader2 className='size-4 animate-spin text-primary' />
          Loading your servers…
        </div>
      )}

      {!loadingGuilds && guilds.length === 0 && (
        <div className='rounded-3xl border border-white/10 bg-white/[0.03] px-6 py-10 text-center'>
          <Shield className='mx-auto mb-3 size-8 text-primary' />
          <h2 className='text-lg font-semibold'>No manageable servers</h2>
          <p className='mx-auto mt-2 max-w-md text-sm text-muted-foreground'>
            You need Manage Server or Administrator in a Discord server to configure Aira.
          </p>
        </div>
      )}

      {ready.length > 0 && (
        <section className='mb-10'>
          <h2 className='mb-3 text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase'>
            Ready to configure
          </h2>
          <div className='grid gap-3 sm:grid-cols-2'>
            {ready.map((guild, i) => (
              <GuildCard key={guild.id} guild={guild} index={i} />
            ))}
          </div>
        </section>
      )}

      {inviteNeeded.length > 0 && (
        <section>
          <h2 className='mb-3 text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase'>
            Invite Aira first
          </h2>
          <div className='grid gap-3 sm:grid-cols-2'>
            {inviteNeeded.map((guild, i) => (
              <GuildCard key={guild.id} guild={guild} index={i} muted />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function GuildCard({
  guild,
  index,
  muted,
}: {
  guild: DashboardGuild;
  index: number;
  muted?: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04 }}
    >
      <Link
        to={`/dashboard/${guild.id}`}
        className={cn(
          'group flex items-center gap-4 rounded-3xl border border-white/8 bg-white/[0.03] p-4',
          'transition duration-200 hover:border-primary/35 hover:bg-primary/10',
          muted && 'opacity-80',
        )}
      >
        <div className='flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#1c1826] text-sm font-semibold ring-1 ring-white/10'>
          {guild.iconUrl ? (
            <img src={guild.iconUrl} alt='' className='size-full object-cover' />
          ) : (
            guildInitials(guild.name)
          )}
        </div>
        <div className='min-w-0 flex-1'>
          <p className='truncate text-base font-semibold'>{guild.name}</p>
          <p className='mt-1 flex items-center gap-1.5 text-xs text-muted-foreground'>
            {guild.botPresent ? (
              <>
                <Bot className='size-3.5 text-emerald-400' />
                Aira joined
              </>
            ) : (
              <>
                <Shield className='size-3.5 text-amber-300' />
                Invite required
              </>
            )}
            {guild.owner ? ' · Owner' : ''}
          </p>
        </div>
        <ArrowRight className='size-4 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-primary' />
      </Link>
    </motion.div>
  );
}
