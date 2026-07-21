import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Clock, Gift, Loader2, Trophy, Users } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { fetchGuildSettings, type GuildSettingsPayload } from '@/lib/dashboardApi';
import { botInviteUrl } from '@/lib/site';
import { useDashboardOutletContext } from '@/lib/useDashboardOutletContext';

function formatCountdown(iso: string) {
  const diff = new Date(iso).getTime() - Date.now();
  if (diff <= 0) return 'Ending soon';
  const hours = Math.floor(diff / 3_600_000);
  const days = Math.floor(hours / 24);
  if (days > 0) return `${days}d ${hours % 24}h left`;
  const minutes = Math.floor((diff % 3_600_000) / 60_000);
  return `${hours}h ${minutes}m left`;
}

export function GuildGiveawaysPage() {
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
        <PageHeader title='Giveaways' icon={Gift} />
        <p className='text-muted-foreground'>
          <a className='text-primary hover:underline' href={botInviteUrl(guild.id)}>
            Invite Aira
          </a>{' '}
          to run giveaways.
        </p>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title='Giveaways'
        icon={Gift}
        description='Active and recent giveaways. Start, end, or reroll with /giveaway in Discord.'
      />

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
        <div className='space-y-8'>
          <section>
            <h2 className='mb-3 text-xs font-black tracking-[0.16em] text-slate-500 uppercase'>Active</h2>
            {payload.giveaways.active.length === 0 ? (
              <div className='rounded-3xl border border-slate-800 bg-[#141B2D] p-6 text-sm text-muted-foreground'>
                No active giveaways. Start one with{' '}
                <code className='rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-[11px]'>/giveaway start</code>.
              </div>
            ) : (
              <div className='grid gap-4 sm:grid-cols-2'>
                {payload.giveaways.active.map((gw) => (
                  <div key={gw.messageId} className='rounded-3xl border border-slate-800 bg-[#141B2D] p-5'>
                    <div className='mb-3 flex items-start justify-between gap-2'>
                      <h3 className='font-outfit text-lg font-bold text-white'>{gw.prize}</h3>
                      <span className='shrink-0 rounded-lg bg-emerald-500/10 px-2 py-1 text-[10px] font-black tracking-widest text-emerald-400 uppercase'>
                        Live
                      </span>
                    </div>
                    <div className='flex flex-wrap gap-3 text-xs text-muted-foreground'>
                      <span className='inline-flex items-center gap-1.5'>
                        <Trophy className='size-3.5 text-primary' />
                        {gw.winnerCount} winner{gw.winnerCount === 1 ? '' : 's'}
                      </span>
                      <span className='inline-flex items-center gap-1.5'>
                        <Users className='size-3.5 text-primary' />
                        {gw.entryCount} entries
                      </span>
                      <span className='inline-flex items-center gap-1.5'>
                        <Clock className='size-3.5 text-primary' />
                        {formatCountdown(gw.expiresAt)}
                      </span>
                    </div>
                    <p className='mt-3 font-mono text-[11px] text-slate-500'>Message {gw.messageId}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {payload.giveaways.ended.length > 0 && (
            <section>
              <h2 className='mb-3 text-xs font-black tracking-[0.16em] text-slate-500 uppercase'>Recently ended</h2>
              <div className='overflow-hidden rounded-3xl border border-slate-800 bg-[#141B2D]'>
                {payload.giveaways.ended.map((gw, i) => (
                  <div
                    key={gw.messageId}
                    className={`flex items-center gap-3 px-5 py-3.5 sm:px-6 ${i > 0 ? 'border-t border-white/5' : ''}`}
                  >
                    <Trophy className='size-4 text-slate-500' />
                    <div className='min-w-0 flex-1'>
                      <p className='truncate text-sm font-medium'>{gw.prize}</p>
                      <p className='text-xs text-muted-foreground'>
                        {gw.winners.length > 0 ? `${gw.winners.length} winner(s)` : 'No valid entries'}
                      </p>
                    </div>
                    <span className='font-mono text-[10px] text-muted-foreground/80'>{gw.messageId}</span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      ) : null}
    </div>
  );
}
