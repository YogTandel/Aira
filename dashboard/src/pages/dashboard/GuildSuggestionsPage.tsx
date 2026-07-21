import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { CheckCircle2, Loader2, Mail, Save } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { DropdownSelect, ToggleSwitch } from '@/components/dashboard/FormElements';
import { fetchGuildSettings, saveGuildSettings, type GuildSettingsPayload } from '@/lib/dashboardApi';
import { botInviteUrl } from '@/lib/site';
import { cn } from '@/lib/utils';
import { useDashboardOutletContext } from '@/lib/useDashboardOutletContext';

export function GuildSuggestionsPage() {
  const { guildId = '' } = useParams();
  const ctx = useDashboardOutletContext();
  const guild = ctx?.activeGuild || ctx?.guilds.find((g) => g.id === guildId);

  const [payload, setPayload] = useState<GuildSettingsPayload | null>(null);
  const [channelId, setChannelId] = useState('');
  const [enabled, setEnabled] = useState(false);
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
    } else {
      setPayload(result.data);
      setChannelId(result.data.suggestions.channelId ?? '');
      setEnabled(result.data.suggestions.enabled);
    }
    setLoading(false);
  }, [guildId]);

  useEffect(() => {
    void load();
  }, [load]);

  const dirty = useMemo(() => {
    if (!payload) return false;
    return channelId !== (payload.suggestions.channelId ?? '') || enabled !== payload.suggestions.enabled;
  }, [payload, channelId, enabled]);

  async function handleSave() {
    if (!guildId || !payload) return;
    setSaving(true);
    setSaveError(null);
    setNotice(null);
    const result = await saveGuildSettings(guildId, {
      suggestions: { channelId: channelId || null, enabled },
    });
    setSaving(false);
    if (!result.ok) {
      setSaveError(result.error);
      return;
    }
    setPayload(result.data);
    setChannelId(result.data.suggestions.channelId ?? '');
    setEnabled(result.data.suggestions.enabled);
    setNotice('Suggestion settings saved.');
  }

  if (!guild) {
    return <div className='p-8 text-sm text-muted-foreground'>Server not found.</div>;
  }

  if (!guild.botPresent) {
    return (
      <div>
        <PageHeader title='Suggestions' icon={Mail} />
        <p className='text-muted-foreground'>
          <a className='text-primary hover:underline' href={botInviteUrl(guild.id)}>
            Invite Aira
          </a>{' '}
          to collect suggestions.
        </p>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title='Suggestions'
        icon={Mail}
        description='Members post to this channel; reacting or replying is handled automatically.'
      >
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
      </PageHeader>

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
        <div className='max-w-xl space-y-5 rounded-3xl border border-slate-800 bg-[#141B2D] p-6 sm:p-8'>
          <DropdownSelect
            label='Suggestion channel'
            value={channelId}
            onValueChange={setChannelId}
            options={payload.channels.filter((c) => c.type !== 4).map((c) => ({ value: c.id, label: `# ${c.name}` }))}
            placeholder='No channel selected'
          />

          <ToggleSwitch
            label='Suggestions enabled'
            description='Turn off to stop accepting new suggestions without clearing the channel.'
            checked={enabled}
            onCheckedChange={setEnabled}
          />

          <p className='text-xs leading-relaxed text-muted-foreground'>
            Same setting as{' '}
            <code className='rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-[11px]'>/setsuggest</code> in
            Discord.
          </p>
        </div>
      ) : null}
    </div>
  );
}
