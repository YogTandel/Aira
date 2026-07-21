import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { CheckCircle2, Loader2, Save, Users2, X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { DropdownSelect } from '@/components/dashboard/FormElements';
import {
  fetchGuildRoles,
  fetchGuildSettings,
  saveGuildSettings,
  type DashboardRole,
} from '@/lib/dashboardApi';
import { botInviteUrl } from '@/lib/site';
import { cn } from '@/lib/utils';
import { useDashboardOutletContext } from '@/lib/useDashboardOutletContext';

const MAX_ROLES = 8;

export function GuildAutorolePage() {
  const { guildId = '' } = useParams();
  const ctx = useDashboardOutletContext();
  const guild = ctx?.activeGuild || ctx?.guilds.find((g) => g.id === guildId);

  const [roles, setRoles] = useState<DashboardRole[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!guildId) return;
    setLoading(true);
    setLoadError(null);
    const [settingsResult, rolesResult] = await Promise.all([
      fetchGuildSettings(guildId),
      fetchGuildRoles(guildId),
    ]);

    if (!settingsResult.ok) {
      setLoadError(settingsResult.error);
    } else {
      setSavedIds(settingsResult.data.autorole.roleIds);
      setSelectedIds(settingsResult.data.autorole.roleIds);
    }

    if (rolesResult.ok) {
      setRoles(rolesResult.data.roles);
    }

    setLoading(false);
  }, [guildId]);

  useEffect(() => {
    void load();
  }, [load]);

  const dirty = useMemo(
    () => JSON.stringify(selectedIds) !== JSON.stringify(savedIds),
    [selectedIds, savedIds],
  );

  const availableRoles = roles.filter((r) => !selectedIds.includes(r.id));
  const roleName = (id: string) => roles.find((r) => r.id === id)?.name || id;

  async function handleSave() {
    if (!guildId) return;
    setSaving(true);
    setSaveError(null);
    setNotice(null);
    const result = await saveGuildSettings(guildId, { autorole: { roleIds: selectedIds } });
    setSaving(false);
    if (!result.ok) {
      setSaveError(result.error);
      return;
    }
    setSavedIds(result.data.autorole.roleIds);
    setSelectedIds(result.data.autorole.roleIds);
    setNotice('Autorole roles saved.');
  }

  if (!guild) {
    return <div className='p-8 text-sm text-muted-foreground'>Server not found.</div>;
  }

  if (!guild.botPresent) {
    return (
      <div>
        <PageHeader title='Autorole' icon={Users2} />
        <p className='text-muted-foreground'>
          <a className='text-primary hover:underline' href={botInviteUrl(guild.id)}>
            Invite Aira
          </a>{' '}
          to configure autorole.
        </p>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title='Autorole'
        icon={Users2}
        description={`Roles assigned automatically when a member joins ${guild.name}. Up to ${MAX_ROLES} roles.`}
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
      ) : (
        <div className='rounded-3xl border border-slate-800 bg-[#141B2D] p-6 sm:p-8'>
          <div className='space-y-2'>
            <p className='text-xs font-black tracking-widest text-slate-500 uppercase'>
              Selected roles ({selectedIds.length}/{MAX_ROLES})
            </p>
            <div className='flex flex-wrap gap-2'>
              {selectedIds.length === 0 && (
                <p className='text-sm text-muted-foreground italic'>No autorole roles configured yet.</p>
              )}
              {selectedIds.map((id) => (
                <span
                  key={id}
                  className='inline-flex items-center gap-2 rounded-2xl border border-primary/20 bg-primary/10 px-3 py-2 text-sm font-bold text-primary'
                >
                  {roleName(id)}
                  <button
                    type='button'
                    onClick={() => setSelectedIds((ids) => ids.filter((i) => i !== id))}
                    className='rounded-full p-0.5 hover:bg-primary/20'
                  >
                    <X className='size-3.5' />
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className='mt-6 max-w-sm'>
            <DropdownSelect
              label='Add a role'
              value=''
              onValueChange={(value) => {
                if (!value || selectedIds.length >= MAX_ROLES) return;
                setSelectedIds((ids) => [...ids, value]);
              }}
              options={availableRoles.map((r) => ({ value: r.id, label: r.name }))}
              placeholder={selectedIds.length >= MAX_ROLES ? `Max ${MAX_ROLES} roles reached` : 'Select a role…'}
              disabled={selectedIds.length >= MAX_ROLES || availableRoles.length === 0}
            />
          </div>

          <p className='mt-6 text-xs leading-relaxed text-muted-foreground'>
            Managed and integration roles are hidden from this list. Same behavior as{' '}
            <code className='rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-[11px]'>/autorole</code> in
            Discord.
          </p>
        </div>
      )}
    </div>
  );
}
