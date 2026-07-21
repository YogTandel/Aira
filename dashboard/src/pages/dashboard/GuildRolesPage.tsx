import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Layers, Loader2, MousePointerClick, SmilePlus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { fetchGuildSettings, type GuildSettingsPayload } from '@/lib/dashboardApi';
import { botInviteUrl } from '@/lib/site';
import { useDashboardOutletContext } from '@/lib/useDashboardOutletContext';

export function GuildRolesPage() {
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
        <PageHeader title='Role Panels' icon={Layers} />
        <p className='text-muted-foreground'>
          <a className='text-primary hover:underline' href={botInviteUrl(guild.id)}>
            Invite Aira
          </a>{' '}
          to view role panels.
        </p>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title='Role Panels'
        icon={Layers}
        description='Reaction, button, and select-menu role panels active in this server. Read-only — manage with slash commands in Discord.'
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
            <h2 className='mb-3 flex items-center gap-2 text-xs font-black tracking-[0.16em] text-slate-500 uppercase'>
              <SmilePlus className='size-4' />
              Reaction & button roles
            </h2>
            {payload.roles.reactionPanels.length === 0 ? (
              <EmptyPanel hint='/rolereaction add' />
            ) : (
              <div className='space-y-3'>
                {payload.roles.reactionPanels.map((panel) => (
                  <div key={panel.messageId} className='rounded-3xl border border-slate-800 bg-[#141B2D] p-5'>
                    <div className='mb-3 flex items-center justify-between'>
                      <span className='font-mono text-xs text-slate-500'>Message {panel.messageId}</span>
                      <span className='rounded-lg bg-primary/10 px-2 py-1 text-[10px] font-black tracking-widest text-primary uppercase'>
                        {panel.type}
                      </span>
                    </div>
                    <div className='flex flex-wrap gap-2'>
                      {panel.roles.map((r) => (
                        <span
                          key={`${panel.messageId}-${r.roleId}`}
                          className='rounded-xl border border-white/5 bg-slate-800/50 px-3 py-1.5 text-xs font-bold text-slate-300'
                        >
                          {r.emojiName || r.emojiKey} → role {r.roleId}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section>
            <h2 className='mb-3 flex items-center gap-2 text-xs font-black tracking-[0.16em] text-slate-500 uppercase'>
              <MousePointerClick className='size-4' />
              Select-menu panels
            </h2>
            {payload.roles.selectPanels.length === 0 ? (
              <EmptyPanel hint='/roleselect add' />
            ) : (
              <div className='space-y-3'>
                {payload.roles.selectPanels.map((panel) => (
                  <div key={panel.messageId} className='rounded-3xl border border-slate-800 bg-[#141B2D] p-5'>
                    <div className='mb-3 flex items-center justify-between'>
                      <span className='font-mono text-xs text-slate-500'>Message {panel.messageId}</span>
                      {panel.placeholder && (
                        <span className='text-xs text-muted-foreground italic'>“{panel.placeholder}”</span>
                      )}
                    </div>
                    <div className='space-y-1.5'>
                      {panel.options.map((opt) => (
                        <div
                          key={`${panel.messageId}-${opt.roleId}`}
                          className='flex items-center gap-2 rounded-xl border border-white/5 bg-slate-800/50 px-3 py-2 text-sm'
                        >
                          {opt.emoji && <span>{opt.emoji}</span>}
                          <span className='font-semibold text-slate-200'>{opt.label}</span>
                          {opt.description && (
                            <span className='truncate text-xs text-muted-foreground'>{opt.description}</span>
                          )}
                          <span className='ml-auto font-mono text-[10px] text-slate-500'>{opt.roleId}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : null}
    </div>
  );
}

function EmptyPanel({ hint }: { hint: string }) {
  return (
    <div className='rounded-3xl border border-slate-800 bg-[#141B2D] p-6 text-sm text-muted-foreground'>
      Nothing configured yet. Use{' '}
      <code className='rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-[11px]'>{hint}</code> in Discord to
      create one.
    </div>
  );
}
