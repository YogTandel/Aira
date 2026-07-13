import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';

import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { useAuth } from '@/context/AuthContext';
import { apiFetch, type DashboardGuild } from '@/lib/dashboardApi';

export function DashboardLayout() {
  const { user, loading } = useAuth();
  const { guildId } = useParams();
  const [guilds, setGuilds] = useState<DashboardGuild[]>([]);
  const [loadingGuilds, setLoadingGuilds] = useState(false);

  useEffect(() => {
    if (loading || !user) {
      setGuilds([]);
      setLoadingGuilds(false);
      return;
    }

    let cancelled = false;
    setLoadingGuilds(true);
    void (async () => {
      const result = await apiFetch<{ guilds: DashboardGuild[] }>('/api/guilds');
      if (cancelled) return;
      if (result.ok) setGuilds(result.data.guilds);
      else setGuilds([]);
      setLoadingGuilds(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [user, loading]);

  const active = guilds.find((g) => g.id === guildId);

  return (
    <DashboardShell
      guilds={guilds}
      activeGuildId={guildId}
      guildName={active?.name}
      loadingGuilds={Boolean(user && loadingGuilds && guilds.length === 0)}
      outletContext={{ guilds, loadingGuilds, activeGuild: active }}
    />
  );
}
