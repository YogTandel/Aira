import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Crown, Loader2, TrendingDown, TrendingUp, UserPlus, Users } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { MetricCard } from '@/components/dashboard/MetricCard';
import { fetchGuildSettings, type GuildSettingsPayload } from '@/lib/dashboardApi';
import { botInviteUrl } from '@/lib/site';
import { useDashboardOutletContext } from '@/lib/useDashboardOutletContext';

export function GuildInvitesPage() {
  const { guildId = '' } = useParams();
  const ctx = useDashboardOutletContext();
  const guild = ctx?.activeGuild || ctx?.guilds.find((g) => g.id === guildId);

  const [payload, setPayload] = useState<GuildSettingsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!guildId) return;
    setLoading(true);
    setLoadError(null);
    const result = await fetchGuildSettings(guildId);
    if (!result.ok) {
      setLoadError(result.error);
      setPayload(null);
    } else {
      setPayload(result.data);
    }
    setLoading(false);
  }, [guildId]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!guild) {
    return <div className='p-8 text-sm text-muted-foreground'>Server not found.</div>;
  }

  if (!guild.botPresent) {
    return (
      <div>
        <PageHeader title='Invites' icon={UserPlus} />
        <p className='text-muted-foreground'>
          <a className='text-primary hover:underline' href={botInviteUrl(guild.id)}>
            Invite Aira
          </a>{' '}
          to track invites.
        </p>
      </div>
    );
  }

  return (
    <div>
      <PageHeader title='Invites' icon={UserPlus} description={`Invite leaderboard for ${guild.name}.`} />

      {loading ? (
        <div className='flex items-center gap-2 py-16 text-muted-foreground'>
          <Loader2 className='size-5 animate-spin text-primary' />
          Loading…
        </div>
      ) : loadError ? (
        <div className='rounded-3xl border border-destructive/30 bg-destructive/5 p-6 text-sm'>
          {loadError}
          <Button variant='outline' className='mt-4 rounded-full' onClick={() => void load()}>
            Retry
          </Button>
        </div>
      ) : payload ? (
        <>
          <div className='mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3'>
            <MetricCard name='Total invites' value={payload.invites.guildTotal} icon={Users} />
            <MetricCard
              name='Tracked inviters'
              value={payload.invites.topInviters.length}
              icon={UserPlus}
            />
            <MetricCard
              name='Top inviter'
              value={payload.invites.topInviters[0]?.total ?? 0}
              icon={Crown}
              description={payload.invites.topInviters[0]?.userId}
            />
          </div>

          <div className='overflow-hidden rounded-3xl border border-slate-800 bg-[#141B2D]'>
            <div className='border-b border-white/5 px-5 py-4 sm:px-6'>
              <h2 className='font-outfit text-base font-bold text-white'>Leaderboard</h2>
              <p className='mt-1 text-sm text-muted-foreground'>Regular + bonus − leaves.</p>
            </div>
            {payload.invites.topInviters.length === 0 ? (
              <div className='px-6 py-10 text-center text-sm text-muted-foreground'>
                No invite activity tracked yet.
              </div>
            ) : (
              <div>
                {payload.invites.topInviters.map((row, i) => (
                  <div
                    key={row.userId}
                    className='flex items-center gap-4 border-t border-white/5 px-5 py-3.5 first:border-t-0 sm:px-6'
                  >
                    <span
                      className={
                        i === 0
                          ? 'flex size-8 items-center justify-center rounded-full bg-amber-500/15 text-sm font-black text-amber-300'
                          : 'flex size-8 items-center justify-center rounded-full bg-slate-800 text-sm font-black text-slate-400'
                      }
                    >
                      {i + 1}
                    </span>
                    <span className='min-w-0 flex-1 truncate font-mono text-sm text-slate-300'>{row.userId}</span>
                    <span className='inline-flex items-center gap-1 text-xs text-emerald-400'>
                      <TrendingUp className='size-3.5' />
                      {row.regular + row.bonus}
                    </span>
                    <span className='inline-flex items-center gap-1 text-xs text-red-400'>
                      <TrendingDown className='size-3.5' />
                      {row.leaves}
                    </span>
                    <span className='w-14 shrink-0 text-right text-sm font-black text-white'>{row.total}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}
