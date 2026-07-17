import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronDown,
  HandHeart,
  Loader2,
  LogOut,
  Save,
  Sparkles,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import {
  fetchGuildSettings,
  saveGuildSettings,
  type DashboardGuild,
  type GreetingMessageConfig,
  type GreetingMessageType,
  type GuildSettingsPayload,
} from '@/lib/dashboardApi';
import { GreetingPreview } from '@/components/dashboard/GreetingPreview';
import type { GreetingPreviewContext } from '@/lib/greetingPreview';
import { botInviteUrl } from '@/lib/site';
import { cn } from '@/lib/utils';

type OutletCtx = { guilds: DashboardGuild[]; activeGuild?: DashboardGuild };
type Section = 'welcome' | 'farewell';

function ChannelSelect({
  value,
  onChange,
  channels,
}: {
  value: string | null;
  onChange: (value: string | null) => void;
  channels: GuildSettingsPayload['channels'];
}) {
  return (
    <div className='relative'>
      <select
        className='h-10 w-full appearance-none rounded-2xl border border-white/8 bg-[#12101a]/80 px-3 pr-9 text-sm outline-none focus-visible:border-primary/40 focus-visible:ring-2 focus-visible:ring-primary/20'
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value || null)}
      >
        <option value=''>Select channel</option>
        {channels
          .filter((c) => c.type !== 4)
          .map((ch) => (
            <option key={ch.id} value={ch.id}>
              # {ch.name}
            </option>
          ))}
      </select>
      <ChevronDown className='pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground' />
    </div>
  );
}

function TypeSelect({
  value,
  onChange,
}: {
  value: GreetingMessageType;
  onChange: (value: GreetingMessageType) => void;
}) {
  return (
    <select
      className='h-10 w-full rounded-2xl border border-white/8 bg-[#12101a]/80 px-3 text-sm outline-none'
      value={value}
      onChange={(e) => onChange(e.target.value as GreetingMessageType)}
    >
      <option value='embed'>Classic embed (recommended)</option>
      <option value='simple'>Simple text</option>
      <option value='container'>Container (Components V2)</option>
    </select>
  );
}

function GreetingEditor({
  label,
  config,
  channels,
  previewCtx,
  onChange,
}: {
  label: string;
  config: GreetingMessageConfig;
  channels: GuildSettingsPayload['channels'];
  previewCtx: GreetingPreviewContext;
  onChange: (patch: Partial<GreetingMessageConfig>) => void;
}) {
  return (
    <div className='grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px] xl:items-start'>
      <section className='overflow-hidden rounded-3xl border border-white/8 bg-white/3'>
      <div className='flex flex-wrap items-center justify-between gap-3 border-b border-white/5 px-5 py-4 sm:px-6'>
        <div>
          <h2 className='text-base font-semibold'>{label}</h2>
          <p className='text-sm text-muted-foreground'>
            Variables: {'{user}'} {'{mention}'} {'{server}'} {'{count}'} {'{avatar}'}{' '}
            {'{server_icon}'}
          </p>
        </div>
        <div className='flex items-center gap-2 rounded-2xl border border-white/8 bg-black/20 px-3 py-2'>
          <Label className='text-xs text-muted-foreground'>Enabled</Label>
          <Switch checked={config.enabled} onCheckedChange={(v) => onChange({ enabled: Boolean(v) })} />
        </div>
      </div>
      <div className='grid gap-4 px-5 py-5 sm:grid-cols-2 sm:px-6'>
        <div className='space-y-2 sm:col-span-2 sm:max-w-md'>
          <Label>Channel</Label>
          <ChannelSelect
            value={config.channelId}
            onChange={(channelId) => onChange({ channelId })}
            channels={channels}
          />
        </div>
        <div className='space-y-2'>
          <Label>Message type</Label>
          <TypeSelect value={config.type} onChange={(type) => onChange({ type })} />
        </div>
        <div className='space-y-2'>
          <Label>Auto-delete (seconds)</Label>
          <Input
            type='number'
            min={0}
            max={120}
            value={config.autoDelete}
            onChange={(e) => onChange({ autoDelete: Number(e.target.value) || 0 })}
          />
        </div>
        <div className='space-y-2 sm:col-span-2'>
          <Label>Content {config.type === 'simple' ? '' : '(optional above card)'}</Label>
          <Textarea
            rows={3}
            value={config.content ?? ''}
            onChange={(e) => onChange({ content: e.target.value || null })}
            placeholder='Welcome {user} to {server}!'
          />
        </div>
        {config.type !== 'simple' && (
          <>
            <div className='space-y-2'>
              <Label>Title</Label>
              <Input
                value={config.title ?? ''}
                onChange={(e) => onChange({ title: e.target.value || null })}
              />
            </div>
            {config.type === 'embed' && (
              <div className='space-y-2'>
                <Label>Color</Label>
                <Input
                  value={config.color ?? ''}
                  onChange={(e) => onChange({ color: e.target.value || null })}
                  placeholder='#9b59b6'
                />
              </div>
            )}
            <div className='space-y-2 sm:col-span-2'>
              <Label>Description</Label>
              <Textarea
                rows={3}
                value={config.description ?? ''}
                onChange={(e) => onChange({ description: e.target.value || null })}
              />
            </div>
            <div className='space-y-2'>
              <Label>Thumbnail</Label>
              <Input
                value={config.thumbnail ?? ''}
                onChange={(e) => onChange({ thumbnail: e.target.value || null })}
                placeholder='{avatar} or URL'
              />
            </div>
            <div className='space-y-2'>
              <Label>Image</Label>
              <Input
                value={config.image ?? ''}
                onChange={(e) => onChange({ image: e.target.value || null })}
                placeholder='{server_icon} or URL'
              />
            </div>
          </>
        )}
        {config.type === 'embed' && (
          <div className='space-y-2 sm:col-span-2'>
            <Label>Footer</Label>
            <Input
              value={config.footer ?? ''}
              onChange={(e) => onChange({ footer: e.target.value || null })}
            />
          </div>
        )}
      </div>
    </section>

      <GreetingPreview config={config} ctx={previewCtx} className='xl:sticky xl:top-6' />
    </div>
  );
}

export function GuildWelcomePage() {
  const { guildId = '' } = useParams();
  const ctx = useOutletContext<OutletCtx>();
  const guild = ctx.activeGuild || ctx.guilds.find((g) => g.id === guildId);

  const [section, setSection] = useState<Section>('welcome');
  const [payload, setPayload] = useState<GuildSettingsPayload | null>(null);
  const [welcome, setWelcome] = useState<GreetingMessageConfig | null>(null);
  const [farewell, setFarewell] = useState<GreetingMessageConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!guildId) return;
    setLoading(true);
    setLoadError(null);
    const result = await fetchGuildSettings(guildId);
    if (!result.ok) {
      setLoadError(result.error);
      setPayload(null);
      setWelcome(null);
      setFarewell(null);
    } else {
      setPayload(result.data);
      setWelcome({ ...result.data.settings.greeting.welcome });
      setFarewell({ ...result.data.settings.greeting.farewell });
    }
    setLoading(false);
  }, [guildId]);

  useEffect(() => {
    void load();
  }, [load]);

  const dirty = useMemo(() => {
    if (!payload || !welcome || !farewell) return false;
    return (
      JSON.stringify(welcome) !== JSON.stringify(payload.settings.greeting.welcome) ||
      JSON.stringify(farewell) !== JSON.stringify(payload.settings.greeting.farewell)
    );
  }, [payload, welcome, farewell]);

  async function handleSave() {
    if (!guildId || !welcome || !farewell || !payload) return;
    setSaving(true);
    setSaveError(null);
    setNotice(null);

    const body: { greeting: { welcome?: Partial<GreetingMessageConfig>; farewell?: Partial<GreetingMessageConfig> } } =
      { greeting: {} };

    if (JSON.stringify(welcome) !== JSON.stringify(payload.settings.greeting.welcome)) {
      body.greeting.welcome = welcome;
    }
    if (JSON.stringify(farewell) !== JSON.stringify(payload.settings.greeting.farewell)) {
      body.greeting.farewell = farewell;
    }

    if (!body.greeting.welcome && !body.greeting.farewell) {
      setNotice('No changes to save.');
      setSaving(false);
      return;
    }

    const result = await saveGuildSettings(guildId, body);
    setSaving(false);
    if (!result.ok) {
      setSaveError(result.error);
      return;
    }

    setPayload(result.data);
    setWelcome({ ...result.data.settings.greeting.welcome });
    setFarewell({ ...result.data.settings.greeting.farewell });
    setNotice('Greeting settings saved.');
  }

  const previewCtx: GreetingPreviewContext = useMemo(
    () => ({
      serverName: payload?.guild.name ?? guild?.name ?? 'Your Server',
      serverIconUrl: payload?.guild.iconUrl ?? guild?.iconUrl ?? null,
      memberCount: payload?.guild.memberCount ?? 0,
    }),
    [payload, guild?.name, guild?.iconUrl],
  );

  if (!guild) {
    return <div className='p-8 text-sm text-muted-foreground'>Server not found.</div>;
  }

  if (!guild.botPresent) {
    return (
      <div className='px-4 py-8 sm:px-8'>
        <h1 className='text-3xl font-bold'>Welcome & Farewell</h1>
        <p className='mt-4 text-muted-foreground'>
          <a className='text-primary hover:underline' href={botInviteUrl(guild.id)}>
            Invite Aira
          </a>{' '}
          to configure greeting messages.
        </p>
      </div>
    );
  }

  const sections = [
    { id: 'welcome' as const, label: 'Welcome', icon: Sparkles },
    { id: 'farewell' as const, label: 'Farewell', icon: LogOut },
  ];

  return (
    <div className='px-4 py-8 sm:px-8'>
      <div className='mb-8 flex flex-wrap items-start justify-between gap-4'>
        <div>
          <div className='mb-1 flex items-center gap-2 text-primary'>
            <HandHeart className='size-4' />
            <p className='text-xs font-semibold tracking-[0.18em] uppercase'>Greeting</p>
          </div>
          <h1 className='text-3xl font-bold tracking-tight'>Welcome & Farewell</h1>
          <p className='mt-2 text-sm text-muted-foreground'>
            Join and leave messages for {guild.name}. Use `/greet setup` or `/farewell setup` in Discord too.
          </p>
        </div>
        <div className='flex flex-col items-end gap-2'>
          <Button
            className={cn('rounded-full px-5', !dirty && 'opacity-70')}
            disabled={!dirty || saving || loading}
            variant={dirty ? 'default' : 'secondary'}
            onClick={() => void handleSave()}
          >
            {saving ? (
              <Loader2 className='size-4 animate-spin' />
            ) : dirty ? (
              <Save className='size-4' />
            ) : (
              <CheckCircle2 className='size-4' />
            )}
            {saving ? 'Saving…' : dirty ? 'Save changes' : 'Saved'}
          </Button>
          {saveError && <p className='text-xs text-red-300/90'>{saveError}</p>}
          {notice && <p className='text-xs text-emerald-300/90'>{notice}</p>}
        </div>
      </div>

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
      ) : payload && welcome && farewell ? (
        <div className='flex flex-col gap-6 lg:flex-row lg:items-start'>
          <nav className='flex shrink-0 flex-col gap-1 sm:w-[200px]'>
            {sections.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type='button'
                  onClick={() => setSection(item.id)}
                  className={cn(
                    'flex items-center gap-2.5 rounded-2xl px-3 py-2.5 text-left text-sm transition',
                    active
                      ? 'bg-primary/15 font-medium shadow-[inset_0_0_0_1px] shadow-primary/25'
                      : 'text-muted-foreground hover:bg-white/5 hover:text-foreground',
                  )}
                >
                  <Icon className='size-4 text-primary' />
                  {item.label}
                </button>
              );
            })}
          </nav>
          <div className='min-w-0 flex-1'>
            {section === 'welcome' ? (
              <GreetingEditor
                label='Welcome message'
                config={welcome}
                channels={payload.channels}
                previewCtx={previewCtx}
                onChange={(patch) => setWelcome((w) => (w ? { ...w, ...patch } : w))}
              />
            ) : (
              <GreetingEditor
                label='Farewell message'
                config={farewell}
                channels={payload.channels}
                previewCtx={previewCtx}
                onChange={(patch) => setFarewell((f) => (f ? { ...f, ...patch } : f))}
              />
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
