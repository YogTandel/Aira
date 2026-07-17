import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronDown,
  Loader2,
  Save,
  ScrollText,
  Settings2,
  Shield,
  Sparkles,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  fetchGuildSettings,
  saveGuildSettings,
  type DashboardGuild,
  type GuildSettingsPayload,
  type GuildSettingsSaveBody,
  type LoggerChannelKey,
} from '@/lib/dashboardApi';
import { botInviteUrl } from '@/lib/site';
import { cn } from '@/lib/utils';

type OutletCtx = {
  guilds: DashboardGuild[];
  activeGuild?: DashboardGuild;
};

type SectionId = 'general' | 'logger' | 'antinuke';

type Draft = {
  prefix: string;
  antinukeEnabled: boolean;
  antinukeLogChannelId: string | null;
  loggerEnabled: boolean;
  loggerCategoryId: string | null;
  loggerChannels: Partial<Record<LoggerChannelKey, string | null>>;
};

const SECTIONS: {
  id: SectionId;
  label: string;
  icon: typeof Sparkles;
  description: string;
}[] = [
  { id: 'general', label: 'General', icon: Sparkles, description: 'Prefix & automod' },
  { id: 'logger', label: 'Logger', icon: ScrollText, description: 'Log channels' },
  { id: 'antinuke', label: 'Antinuke', icon: Shield, description: 'Server protection' },
];

function payloadToDraft(payload: GuildSettingsPayload): Draft {
  return {
    prefix: payload.settings.prefix,
    antinukeEnabled: payload.settings.antinuke.enabled,
    antinukeLogChannelId: payload.settings.antinuke.logChannelId,
    loggerEnabled: payload.settings.logger.enabled,
    loggerCategoryId: payload.settings.logger.categoryId,
    loggerChannels: { ...payload.settings.logger.channels },
  };
}

function SettingsPanel({
  title,
  description,
  action,
  children,
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className='overflow-hidden rounded-3xl border border-white/8 bg-white/3'>
      <div className='flex flex-wrap items-start justify-between gap-3 border-b border-white/5 px-5 py-4 sm:px-6'>
        <div className='min-w-0'>
          <h2 className='text-base font-semibold tracking-tight'>{title}</h2>
          {description ? (
            <p className='mt-1 text-sm text-muted-foreground'>{description}</p>
          ) : null}
        </div>
        {action}
      </div>
      <div className='px-5 py-5 sm:px-6'>{children}</div>
    </section>
  );
}

function ChannelSelect({
  value,
  onChange,
  channels,
  placeholder = 'Select channel',
  allowNone = true,
}: {
  value: string | null;
  onChange: (value: string | null) => void;
  channels: GuildSettingsPayload['channels'];
  placeholder?: string;
  allowNone?: boolean;
}) {
  return (
    <div className='relative'>
      <select
        className={cn(
          'h-10 w-full appearance-none rounded-2xl border border-white/8 bg-[#12101a]/80',
          'px-3 pr-9 text-sm outline-none transition',
          'focus-visible:border-primary/40 focus-visible:ring-2 focus-visible:ring-primary/20',
        )}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value || null)}
      >
        {allowNone && <option value=''>{placeholder}</option>}
        {channels.map((ch) => (
          <option key={ch.id} value={ch.id}>
            {ch.type === 4 ? `📁 ${ch.name}` : `# ${ch.name}`}
          </option>
        ))}
      </select>
      <ChevronDown className='pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground' />
    </div>
  );
}

function SectionNav({
  active,
  onChange,
}: {
  active: SectionId;
  onChange: (id: SectionId) => void;
}) {
  return (
    <nav className='flex shrink-0 flex-col gap-1 sm:w-[210px]'>
      <p className='mb-2 px-2 text-[10px] font-semibold tracking-[0.16em] text-muted-foreground/80 uppercase'>
        Modules
      </p>
      {SECTIONS.map((section) => {
        const Icon = section.icon;
        const isActive = active === section.id;
        return (
          <button
            key={section.id}
            type='button'
            onClick={() => onChange(section.id)}
            className={cn(
              'flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition',
              'hover:bg-white/5',
              isActive
                ? 'bg-primary/15 text-foreground shadow-[inset_0_0_0_1px] shadow-primary/25'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <span
              className={cn(
                'flex size-8 shrink-0 items-center justify-center rounded-xl',
                isActive ? 'bg-primary/20 text-primary' : 'bg-white/5 text-muted-foreground',
              )}
            >
              <Icon className='size-4' />
            </span>
            <span className='min-w-0'>
              <span className='block text-sm font-medium'>{section.label}</span>
              <span className='block truncate text-[11px] text-muted-foreground'>
                {section.description}
              </span>
            </span>
          </button>
        );
      })}
    </nav>
  );
}

export function GuildSettingsPage() {
  const { guildId = '' } = useParams();
  const ctx = useOutletContext<OutletCtx>();
  const guild = ctx.activeGuild || ctx.guilds.find((g) => g.id === guildId);

  const [section, setSection] = useState<SectionId>('general');
  const [payload, setPayload] = useState<GuildSettingsPayload | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!guildId) return;
    setLoading(true);
    setLoadError(null);
    setSaveError(null);
    setNotice(null);

    const result = await fetchGuildSettings(guildId);
    if (!result.ok) {
      setLoadError(result.error);
      setPayload(null);
      setDraft(null);
    } else {
      setPayload(result.data);
      setDraft(payloadToDraft(result.data));
    }
    setLoading(false);
  }, [guildId]);

  useEffect(() => {
    void load();
  }, [load]);

  const dirty = useMemo(() => {
    if (!payload || !draft) return false;
    return JSON.stringify(payloadToDraft(payload)) !== JSON.stringify(draft);
  }, [payload, draft]);

  async function handleSave() {
    if (!guildId || !draft || !payload) return;

    const body: GuildSettingsSaveBody = {};

    if (draft.prefix !== payload.settings.prefix) {
      body.prefix = draft.prefix;
    }

    if (
      draft.antinukeEnabled !== payload.settings.antinuke.enabled ||
      draft.antinukeLogChannelId !== payload.settings.antinuke.logChannelId
    ) {
      body.antinuke = {
        enabled: draft.antinukeEnabled,
        logChannelId: draft.antinukeLogChannelId,
      };
    }

    const loggerChanged =
      draft.loggerEnabled !== payload.settings.logger.enabled ||
      draft.loggerCategoryId !== payload.settings.logger.categoryId ||
      JSON.stringify(draft.loggerChannels) !== JSON.stringify(payload.settings.logger.channels);

    if (loggerChanged) {
      body.logger = {
        enabled: draft.loggerEnabled,
        categoryId: draft.loggerCategoryId,
        channels: draft.loggerChannels,
      };
    }

    if (!Object.keys(body).length) {
      setNotice('No changes to save.');
      return;
    }

    setSaving(true);
    setSaveError(null);
    setNotice(null);

    const result = await saveGuildSettings(guildId, body);
    setSaving(false);

    if (!result.ok) {
      setSaveError(result.error);
      return;
    }

    setPayload(result.data);
    setDraft(payloadToDraft(result.data));
    setNotice('Settings saved.');
  }

  if (!guild) {
    return (
      <div className='p-8 text-sm text-muted-foreground'>
        Server not found in your manageable list.
      </div>
    );
  }

  if (!guild.botPresent) {
    return (
      <div className='px-4 py-8 sm:px-8'>
        <div className='mb-6'>
          <div className='mb-1 flex items-center gap-2 text-primary'>
            <Settings2 className='size-4' />
            <p className='text-xs font-semibold tracking-[0.18em] uppercase'>Configuration</p>
          </div>
          <h1 className='text-3xl font-bold tracking-tight'>Settings</h1>
        </div>
        <SettingsPanel
          title='Invite Aira first'
          description='Settings load from the bot in your server. Invite Aira, then come back here.'
        >
          <Button
            className='rounded-full'
            render={<a href={botInviteUrl(guild.id)} target='_blank' rel='noreferrer' />}
          >
            Invite Aira
          </Button>
        </SettingsPanel>
      </div>
    );
  }

  return (
    <div className='px-4 py-8 sm:px-8'>
      <div className='mb-8 flex flex-wrap items-start justify-between gap-4'>
        <div>
          <div className='mb-1 flex items-center gap-2 text-primary'>
            <Settings2 className='size-4' />
            <p className='text-xs font-semibold tracking-[0.18em] uppercase'>Configuration</p>
          </div>
          <h1 className='text-3xl font-bold tracking-tight'>Settings</h1>
          <p className='mt-2 max-w-xl text-sm text-muted-foreground'>
            Prefix, logging, and antinuke for {guild.name}.
          </p>
        </div>

        <div className='flex flex-col items-end gap-2'>
          <Button
            className={cn('rounded-full px-5', !dirty && 'opacity-70')}
            disabled={!dirty || saving || loading || !draft}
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
          {saveError && (
            <p className='max-w-xs text-right text-xs text-red-300/90'>{saveError}</p>
          )}
          {notice && (
            <p className='text-xs text-emerald-300/90'>{notice}</p>
          )}
        </div>
      </div>

      {loading ? (
        <div className='flex items-center gap-2 py-16 text-muted-foreground'>
          <Loader2 className='size-5 animate-spin text-primary' />
          Loading settings…
        </div>
      ) : loadError ? (
        <SettingsPanel title='Could not load settings' description={loadError}>
          <Button variant='outline' className='rounded-full' onClick={() => void load()}>
            Retry
          </Button>
        </SettingsPanel>
      ) : payload && draft ? (
        <div className='flex flex-col gap-6 lg:flex-row lg:items-start'>
          <SectionNav active={section} onChange={setSection} />

          <div className='min-w-0 flex-1 space-y-4'>
            {section === 'general' && (
              <>
                <SettingsPanel
                  title='Command prefix'
                  description={
                    <>
                      Used for text commands in this server. Default is{' '}
                      <code className='rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-xs'>
                        {payload.settings.defaultPrefix}
                      </code>
                      .
                    </>
                  }
                >
                  <div className='max-w-xs space-y-2'>
                    <Label htmlFor='prefix'>Prefix</Label>
                    <Input
                      id='prefix'
                      maxLength={5}
                      className='h-12 max-w-[120px] text-center font-mono text-lg tracking-widest'
                      value={draft.prefix}
                      onChange={(e) =>
                        setDraft((d) => (d ? { ...d, prefix: e.target.value } : d))
                      }
                    />
                    {!payload.settings.prefixConfigured && (
                      <p className='text-xs text-muted-foreground'>
                        Using the global default until you save a custom prefix.
                      </p>
                    )}
                  </div>
                </SettingsPanel>

                <SettingsPanel
                  title='Automod'
                  description='Read-only summary from the bot database.'
                >
                  <div className='flex flex-wrap gap-2'>
                    <Badge className='rounded-full border-white/10 bg-white/5 px-3 py-1 text-xs'>
                      {payload.settings.automod.ruleCount} rules
                    </Badge>
                    <Badge className='rounded-full border-white/10 bg-white/5 px-3 py-1 text-xs'>
                      {payload.settings.automod.enabledRules} enabled
                    </Badge>
                    {payload.settings.automod.logChannelId ? (
                      <Badge className='rounded-full bg-sky-500/15 px-3 py-1 text-xs text-sky-200'>
                        Log channel set
                      </Badge>
                    ) : (
                      <Badge className='rounded-full border-white/10 bg-white/5 px-3 py-1 text-xs'>
                        No log channel
                      </Badge>
                    )}
                  </div>
                </SettingsPanel>
              </>
            )}

            {section === 'logger' && (
              <SettingsPanel
                title='Server logging'
                description={
                  <>
                    Same settings as{' '}
                    <code className='rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-xs'>
                      /logsetup
                    </code>{' '}
                    in Discord.
                  </>
                }
                action={
                  <div className='flex items-center gap-2.5 rounded-2xl border border-white/8 bg-black/20 px-3 py-2'>
                    <Label htmlFor='logger-enabled' className='text-xs text-muted-foreground'>
                      Enabled
                    </Label>
                    <Switch
                      id='logger-enabled'
                      checked={draft.loggerEnabled}
                      onCheckedChange={(checked) =>
                        setDraft((d) => (d ? { ...d, loggerEnabled: Boolean(checked) } : d))
                      }
                    />
                  </div>
                }
              >
                <div className='space-y-5'>
                  <div className='max-w-md space-y-2'>
                    <Label>Log category (optional)</Label>
                    <ChannelSelect
                      value={draft.loggerCategoryId}
                      onChange={(value) =>
                        setDraft((d) => (d ? { ...d, loggerCategoryId: value } : d))
                      }
                      channels={payload.channels.filter((c) => c.type === 4)}
                      placeholder='No category'
                    />
                  </div>

                  <div className='grid gap-3 sm:grid-cols-2'>
                    {payload.meta.loggerLabels.map((meta) => (
                      <div
                        key={meta.key}
                        className='rounded-2xl border border-white/6 bg-[#0e0c14]/60 p-4'
                      >
                        <div className='mb-3'>
                          <p className='text-sm font-medium'>{meta.label}</p>
                          <p className='text-xs text-muted-foreground'>#{meta.channelName}</p>
                        </div>
                        <ChannelSelect
                          value={draft.loggerChannels[meta.key] ?? null}
                          onChange={(value) =>
                            setDraft((d) =>
                              d
                                ? {
                                    ...d,
                                    loggerChannels: { ...d.loggerChannels, [meta.key]: value },
                                  }
                                : d,
                            )
                          }
                          channels={payload.channels.filter((c) => c.type !== 4)}
                          placeholder='Not assigned'
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </SettingsPanel>
            )}

            {section === 'antinuke' && (
              <SettingsPanel
                title='Antinuke'
                description='Protects against mass bans, channel deletes, webhook abuse, and more.'
                action={
                  <div className='flex items-center gap-2.5 rounded-2xl border border-white/8 bg-black/20 px-3 py-2'>
                    <Label htmlFor='antinuke-enabled' className='text-xs text-muted-foreground'>
                      Enabled
                    </Label>
                    <Switch
                      id='antinuke-enabled'
                      checked={draft.antinukeEnabled}
                      onCheckedChange={(checked) =>
                        setDraft((d) => (d ? { ...d, antinukeEnabled: Boolean(checked) } : d))
                      }
                    />
                  </div>
                }
              >
                <div className='max-w-md space-y-4'>
                  <div className='space-y-2'>
                    <Label>Log channel</Label>
                    <ChannelSelect
                      value={draft.antinukeLogChannelId}
                      onChange={(value) =>
                        setDraft((d) => (d ? { ...d, antinukeLogChannelId: value } : d))
                      }
                      channels={payload.channels.filter((c) => c.type !== 4)}
                      placeholder='No log channel'
                    />
                  </div>
                  <p className='text-xs leading-relaxed text-muted-foreground'>
                    Whitelist and extra-owner settings stay in Discord via{' '}
                    <code className='rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-[11px]'>
                      /antinuke
                    </code>{' '}
                    commands for now.
                  </p>
                </div>
              </SettingsPanel>
            )}

            <div className='flex flex-wrap items-center gap-x-3 gap-y-1 px-1 text-xs text-muted-foreground'>
              <span>{dirty ? 'You have unsaved changes.' : 'All changes saved.'}</span>
              <Link
                to={`/dashboard/${guildId}/channels`}
                className='font-medium text-primary hover:underline'
              >
                View channels
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
