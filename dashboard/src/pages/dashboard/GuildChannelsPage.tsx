import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Hash, Loader2, Megaphone, MessageSquare, Volume2 } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/dashboard/PageHeader';
import {
  apiFetch,
  channelTypeLabel,
  type DashboardChannel,
} from '@/lib/dashboardApi';
import { botInviteUrl } from '@/lib/site';
import { cn } from '@/lib/utils';

function ChannelIcon({ type }: { type: number }) {
  if (type === 2 || type === 13) return <Volume2 className='size-4 text-muted-foreground' />;
  if (type === 5) return <Megaphone className='size-4 text-muted-foreground' />;
  if (type === 15) return <MessageSquare className='size-4 text-muted-foreground' />;
  return <Hash className='size-4 text-muted-foreground' />;
}

export function GuildChannelsPage() {
  const { guildId = '' } = useParams();
  const [channels, setChannels] = useState<DashboardChannel[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!guildId) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    void (async () => {
      const result = await apiFetch<{ channels: DashboardChannel[] }>(
        `/api/guilds/${guildId}/channels`,
      );
      if (cancelled) return;
      if (!result.ok) {
        setError(result.error);
        setChannels([]);
      } else {
        setChannels(result.data.channels);
      }
      setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [guildId]);

  const grouped = useMemo(() => {
    const categories = channels
      .filter((c) => c.isCategory ?? c.type === 4)
      .sort((a, b) => a.position - b.position);
    const byParent = new Map<string | null, DashboardChannel[]>();
    for (const ch of channels.filter((c) => !(c.isCategory ?? c.type === 4))) {
      const key = ch.parentId;
      const list = byParent.get(key) || [];
      list.push(ch);
      byParent.set(key, list);
    }
    for (const list of byParent.values()) {
      list.sort((a, b) => a.position - b.position);
    }
    return { categories, byParent };
  }, [channels]);

  return (
    <div>
      <PageHeader title='Channel list' description='Loaded after verifying Manage Server permission.' icon={Hash}>
        <Badge variant='outline' className='border-white/15'>
          {channels.filter((c) => !(c.isCategory ?? c.type === 4)).length} channels
        </Badge>
      </PageHeader>

      {loading && (
        <div className='flex items-center gap-2 text-muted-foreground'>
          <Loader2 className='size-4 animate-spin text-primary' />
          Loading channels…
        </div>
      )}

      {!loading && error && (
        <div className='rounded-3xl border border-slate-800 bg-[#141B2D] p-6'>
          <h2 className='font-outfit text-base font-semibold text-white'>Channels unavailable</h2>
          <p className='mt-1 text-sm text-muted-foreground'>{error}</p>
          <div className='mt-4 flex gap-2'>
            <Button className='rounded-full' render={<a href={botInviteUrl(guildId)} target='_blank' rel='noreferrer' />}>
              Invite Aira
            </Button>
            <Button variant='ghost' className='rounded-full' render={<Link to={`/dashboard/${guildId}`} />}>
              Back to overview
            </Button>
          </div>
        </div>
      )}

      {!loading && !error && (
        <div className='space-y-6'>
          {(grouped.byParent.get(null) || []).length > 0 && (
            <ChannelGroup title='Uncategorized' channels={grouped.byParent.get(null) || []} />
          )}
          {grouped.categories.map((cat) => (
            <ChannelGroup key={cat.id} title={cat.name} channels={grouped.byParent.get(cat.id) || []} />
          ))}
        </div>
      )}
    </div>
  );
}

function ChannelGroup({ title, channels }: { title: string; channels: DashboardChannel[] }) {
  if (!channels.length) return null;
  return (
    <section>
      <h2 className='mb-2 px-1 text-[11px] font-black tracking-[0.16em] text-slate-500 uppercase'>{title}</h2>
      <div className='overflow-hidden rounded-3xl border border-slate-800 bg-[#141B2D]'>
        {channels.map((ch, i) => (
          <div
            key={ch.id}
            className={cn(
              'flex items-center gap-3 px-4 py-3.5 transition hover:bg-white/[0.03]',
              i > 0 && 'border-t border-white/5',
            )}
          >
            <ChannelIcon type={ch.type} />
            <div className='min-w-0 flex-1'>
              <p className='truncate text-sm font-medium'>{ch.name}</p>
              <p className='text-xs text-muted-foreground'>{channelTypeLabel(ch)}</p>
            </div>
            <span className='font-mono text-[10px] text-muted-foreground/80'>{ch.id}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
