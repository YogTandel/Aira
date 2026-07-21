import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ListChecks, Loader2, Plus, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { DropdownSelect, FormInput } from '@/components/dashboard/FormElements';
import {
  fetchGuildSettings,
  saveGuildSettings,
  type GuildSettingsPayload,
  type MemberCounterType,
} from '@/lib/dashboardApi';
import { botInviteUrl } from '@/lib/site';
import { useDashboardOutletContext } from '@/lib/useDashboardOutletContext';

const COUNTER_TYPES: { value: MemberCounterType; label: string }[] = [
  { value: 'members', label: 'Total members' },
  { value: 'humans', label: 'Humans only' },
  { value: 'bots', label: 'Bots only' },
  { value: 'boosts', label: 'Server boosts' },
  { value: 'online', label: 'Online members' },
  { value: 'channels', label: 'Channel count' },
  { value: 'roles', label: 'Role count' },
];

export function GuildCountersPage() {
  const { guildId = '' } = useParams();
  const ctx = useDashboardOutletContext();
  const guild = ctx?.activeGuild || ctx?.guilds.find((g) => g.id === guildId);

  const [payload, setPayload] = useState<GuildSettingsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [newChannelId, setNewChannelId] = useState('');
  const [newTemplate, setNewTemplate] = useState('Members: {count}');
  const [newType, setNewType] = useState<MemberCounterType>('members');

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

  async function handleAdd() {
    if (!guildId || !newChannelId || !newTemplate.trim()) return;
    setBusy(true);
    setError(null);
    const result = await saveGuildSettings(guildId, {
      counters: { upsert: [{ channelId: newChannelId, template: newTemplate.trim(), counterType: newType }] },
    });
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setPayload(result.data);
    setNewChannelId('');
    setNewTemplate('Members: {count}');
  }

  async function handleRemove(channelId: string) {
    if (!guildId) return;
    setBusy(true);
    setError(null);
    const result = await saveGuildSettings(guildId, { counters: { remove: [channelId] } });
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setPayload(result.data);
  }

  if (!guild) {
    return <div className='p-8 text-sm text-muted-foreground'>Server not found.</div>;
  }

  if (!guild.botPresent) {
    return (
      <div>
        <PageHeader title='Counters' icon={ListChecks} />
        <p className='text-muted-foreground'>
          <a className='text-primary hover:underline' href={botInviteUrl(guild.id)}>
            Invite Aira
          </a>{' '}
          to set up member counters.
        </p>
      </div>
    );
  }

  const channelName = (id: string) => payload?.channels.find((c) => c.id === id)?.name ?? id;

  return (
    <div>
      <PageHeader
        title='Counters'
        icon={ListChecks}
        description='Voice channels renamed automatically to show live stats. Same as /counter in Discord.'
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
        <div className='space-y-6'>
          <div className='overflow-hidden rounded-3xl border border-slate-800 bg-[#141B2D]'>
            <div className='border-b border-white/5 px-5 py-4 sm:px-6'>
              <h2 className='font-outfit text-base font-bold text-white'>Active counters</h2>
            </div>
            {payload.counters.length === 0 ? (
              <div className='px-6 py-8 text-center text-sm text-muted-foreground'>No counters configured yet.</div>
            ) : (
              <div>
                {payload.counters.map((counter, i) => (
                  <div
                    key={counter.id}
                    className={`flex items-center gap-3 px-5 py-3.5 sm:px-6 ${i > 0 ? 'border-t border-white/5' : ''}`}
                  >
                    <div className='min-w-0 flex-1'>
                      <p className='truncate text-sm font-semibold'>#{channelName(counter.channelId)}</p>
                      <p className='truncate text-xs text-muted-foreground'>{counter.template}</p>
                    </div>
                    <span className='rounded-lg bg-primary/10 px-2 py-1 text-[10px] font-black tracking-widest text-primary uppercase'>
                      {counter.counterType}
                    </span>
                    <Button
                      size='icon'
                      variant='ghost'
                      disabled={busy}
                      onClick={() => void handleRemove(counter.channelId)}
                      className='text-destructive hover:text-destructive'
                    >
                      <Trash2 className='size-4' />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className='rounded-3xl border border-slate-800 bg-[#141B2D] p-6 sm:p-8'>
            <h2 className='mb-4 font-outfit text-base font-bold text-white'>Add a counter</h2>
            <div className='grid gap-4 sm:grid-cols-2'>
              <DropdownSelect
                label='Channel'
                value={newChannelId}
                onValueChange={setNewChannelId}
                options={payload.channels
                  .filter((c) => c.type !== 4)
                  .map((c) => ({ value: c.id, label: `# ${c.name}` }))}
                placeholder='Select channel'
              />
              <DropdownSelect
                label='Counter type'
                value={newType}
                onValueChange={(v) => setNewType(v as MemberCounterType)}
                options={COUNTER_TYPES}
                allowNone={false}
              />
              <FormInput
                label='Channel name template'
                className='sm:col-span-2'
                value={newTemplate}
                onChange={(e) => setNewTemplate(e.target.value)}
                placeholder='Members: {count}'
              />
            </div>
            {error && <p className='mt-3 text-xs text-red-300/90'>{error}</p>}
            <Button
              className='mt-5 rounded-full'
              disabled={busy || !newChannelId || !newTemplate.trim()}
              onClick={() => void handleAdd()}
            >
              <Plus className='size-4' />
              {busy ? 'Saving…' : 'Add counter'}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
