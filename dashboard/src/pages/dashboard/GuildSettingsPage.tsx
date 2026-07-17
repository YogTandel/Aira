import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import { Loader2, Save, ScrollText, Settings2, Shield, Sparkles } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  fetchGuildSettings,
  saveGuildSettings,
  type DashboardGuild,
  type GuildSettingsPayload,
  type GuildSettingsSaveBody,
  type LoggerChannelKey,
} from '@/lib/dashboardApi';
import { botInviteUrl } from '@/lib/site';

type OutletCtx = {
  guilds: DashboardGuild[];
  activeGuild?: DashboardGuild;
};

type Draft = {
  prefix: string;
  antinukeEnabled: boolean;
  antinukeLogChannelId: string | null;
  loggerEnabled: boolean;
  loggerCategoryId: string | null;
  loggerChannels: Partial<Record<LoggerChannelKey, string | null>>;
};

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
    <select
      className='h-9 w-full rounded-3xl border border-transparent bg-input/50 px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30'
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value || null)}
    >
      {allowNone && <option value=''>{placeholder}</option>}
      {channels.map((ch) => (
        <option key={ch.id} value={ch.id}>
          #{ch.name}
        </option>
      ))}
    </select>
  );
}

export function GuildSettingsPage() {
  const { guildId = '' } = useParams();
  const ctx = useOutletContext<OutletCtx>();
  const guild = ctx.activeGuild || ctx.guilds.find((g) => g.id === guildId);

  const [payload, setPayload] = useState<GuildSettingsPayload | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!guildId) return;
    setLoading(true);
    setError(null);
    setNotice(null);

    const result = await fetchGuildSettings(guildId);
    if (!result.ok) {
      setError(result.error);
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
    const base = payloadToDraft(payload);
    return JSON.stringify(base) !== JSON.stringify(draft);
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
    setError(null);
    setNotice(null);

    const result = await saveGuildSettings(guildId, body);
    setSaving(false);

    if (!result.ok) {
      setError(result.error);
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
      <div className='px-4 py-8 sm:px-6'>
        <div className='mb-6 flex items-center gap-2'>
          <Settings2 className='size-5 text-primary' />
          <h1 className='text-2xl font-bold tracking-tight'>Settings</h1>
        </div>
        <Card className='border-border/50 bg-card/70'>
          <CardHeader>
            <CardTitle className='text-base'>Invite Aira first</CardTitle>
            <CardDescription>
              Settings load from the bot in your server. Invite Aira, then come back here.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              className='rounded-full'
              render={<a href={botInviteUrl(guild.id)} target='_blank' rel='noreferrer' />}
            >
              Invite Aira
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className='px-4 py-8 sm:px-6'>
      <div className='mb-6 flex flex-wrap items-center justify-between gap-4'>
        <div>
          <div className='mb-1 flex items-center gap-2 text-primary'>
            <Settings2 className='size-4' />
            <p className='text-xs font-semibold tracking-[0.18em] uppercase'>Configuration</p>
          </div>
          <h1 className='text-2xl font-bold tracking-tight'>Settings</h1>
          <p className='mt-1 text-sm text-muted-foreground'>
            Prefix, logging, and antinuke for {guild.name}.
          </p>
        </div>
        <Button
          className='rounded-full'
          disabled={!dirty || saving || loading || !draft}
          onClick={() => void handleSave()}
        >
          {saving ? (
            <Loader2 className='size-4 animate-spin' />
          ) : (
            <Save className='size-4' />
          )}
          Save changes
        </Button>
      </div>

      {loading ? (
        <div className='flex items-center gap-2 py-16 text-muted-foreground'>
          <Loader2 className='size-5 animate-spin text-primary' />
          Loading settings…
        </div>
      ) : error ? (
        <Card className='border-destructive/30 bg-destructive/5'>
          <CardHeader>
            <CardTitle className='text-base text-destructive'>Could not load settings</CardTitle>
            <CardDescription>{error}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant='outline' className='rounded-full' onClick={() => void load()}>
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : payload && draft ? (
        <>
          {notice && (
            <div className='mb-4 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200'>
              {notice}
            </div>
          )}

          <Tabs defaultValue='general' className='gap-6'>
            <TabsList className='rounded-full bg-white/5'>
              <TabsTrigger value='general'>
                <Sparkles className='size-4' />
                General
              </TabsTrigger>
              <TabsTrigger value='logger'>
                <ScrollText className='size-4' />
                Logger
              </TabsTrigger>
              <TabsTrigger value='antinuke'>
                <Shield className='size-4' />
                Antinuke
              </TabsTrigger>
            </TabsList>

            <TabsContent value='general'>
              <Card className='border-white/8 bg-white/3'>
                <CardHeader>
                  <CardTitle className='text-base'>Command prefix</CardTitle>
                  <CardDescription>
                    Used for text commands in this server. Default is{' '}
                    <code className='rounded bg-white/10 px-1.5 py-0.5'>
                      {payload.settings.defaultPrefix}
                    </code>
                    .
                  </CardDescription>
                </CardHeader>
                <CardContent className='max-w-sm space-y-3'>
                  <div className='space-y-2'>
                    <Label htmlFor='prefix'>Prefix</Label>
                    <Input
                      id='prefix'
                      maxLength={5}
                      value={draft.prefix}
                      onChange={(e) =>
                        setDraft((d) => (d ? { ...d, prefix: e.target.value } : d))
                      }
                    />
                  </div>
                  {!payload.settings.prefixConfigured && (
                    <p className='text-xs text-muted-foreground'>
                      Using the global default until you save a custom prefix.
                    </p>
                  )}
                </CardContent>
              </Card>

              <Card className='mt-4 border-white/8 bg-white/3'>
                <CardHeader>
                  <CardTitle className='text-base'>Automod</CardTitle>
                  <CardDescription>Read-only summary from the bot database.</CardDescription>
                </CardHeader>
                <CardContent className='flex flex-wrap gap-2'>
                  <Badge variant='outline'>{payload.settings.automod.ruleCount} rules</Badge>
                  <Badge variant='outline'>{payload.settings.automod.enabledRules} enabled</Badge>
                  {payload.settings.automod.logChannelId ? (
                    <Badge className='bg-sky-500/15 text-sky-200'>Log channel set</Badge>
                  ) : (
                    <Badge variant='outline'>No log channel</Badge>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value='logger'>
              <Card className='border-white/8 bg-white/3'>
                <CardHeader>
                  <div className='flex flex-wrap items-center justify-between gap-3'>
                    <div>
                      <CardTitle className='text-base'>Server logging</CardTitle>
                      <CardDescription>
                        Same settings as{' '}
                        <code className='rounded bg-white/10 px-1.5 py-0.5'>/logsetup</code> in
                        Discord.
                      </CardDescription>
                    </div>
                    <div className='flex items-center gap-2'>
                      <Label htmlFor='logger-enabled' className='text-sm text-muted-foreground'>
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
                  </div>
                </CardHeader>
                <CardContent className='space-y-4'>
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

                  <div className='grid gap-3 lg:grid-cols-2'>
                    {payload.meta.loggerLabels.map((meta) => (
                      <div
                        key={meta.key}
                        className='rounded-2xl border border-white/6 bg-black/20 p-4'
                      >
                        <div className='mb-2'>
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
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value='antinuke'>
              <Card className='border-white/8 bg-white/3'>
                <CardHeader>
                  <div className='flex flex-wrap items-center justify-between gap-3'>
                    <div>
                      <CardTitle className='text-base'>Antinuke</CardTitle>
                      <CardDescription>
                        Protects against mass bans, channel deletes, webhook abuse, and more.
                      </CardDescription>
                    </div>
                    <div className='flex items-center gap-2'>
                      <Label htmlFor='antinuke-enabled' className='text-sm text-muted-foreground'>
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
                  </div>
                </CardHeader>
                <CardContent className='max-w-md space-y-4'>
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
                  <p className='text-xs text-muted-foreground'>
                    Whitelist and extra-owner settings stay in Discord via{' '}
                    <code className='rounded bg-white/10 px-1.5 py-0.5'>/antinuke</code> commands
                    for now.
                  </p>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          <p className='mt-6 text-xs text-muted-foreground'>
            {dirty ? 'You have unsaved changes.' : 'All changes saved.'}{' '}
            <Link to={`/dashboard/${guildId}/channels`} className='text-primary hover:underline'>
              View channels
            </Link>
          </p>
        </>
      ) : null}
    </div>
  );
}
