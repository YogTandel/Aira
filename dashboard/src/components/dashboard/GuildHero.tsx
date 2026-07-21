import { Hash, Shield, Users } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { botInviteUrl } from '@/lib/site';

function guildInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
}

export function GuildHero({
  id,
  name,
  iconUrl,
  memberCount,
  channelCount,
  botPresent,
  owner,
}: {
  id: string;
  name: string;
  iconUrl?: string | null;
  memberCount?: number;
  channelCount?: number;
  botPresent: boolean;
  owner?: boolean;
}) {
  return (
    <div className='relative mb-8 overflow-hidden rounded-[2.5rem] border border-slate-800 bg-[#141B2D] p-6 shadow-2xl shadow-black/30 sm:p-8'>
      <div className='absolute -top-16 -right-16 size-48 rounded-full bg-primary/10 blur-3xl' />
      <div className='relative z-10 flex flex-wrap items-center gap-6'>
        <div className='flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-3xl border-4 border-slate-800 bg-primary/20 text-2xl font-black text-primary shadow-2xl'>
          {iconUrl ? (
            <img src={iconUrl} alt='' className='size-full object-cover' />
          ) : (
            guildInitials(name)
          )}
        </div>

        <div className='min-w-0 flex-1'>
          <div className='flex flex-wrap items-center gap-2'>
            <h1 className='truncate font-outfit text-3xl font-black tracking-tight text-white'>{name}</h1>
            <span className='rounded-xl border border-white/5 bg-black/20 px-3 py-1 font-mono text-[11px] font-bold text-slate-400'>
              {id}
            </span>
          </div>
          <div className='mt-3 flex flex-wrap gap-2'>
            {botPresent ? (
              <Badge className='bg-emerald-500/15 text-emerald-300'>Aira present</Badge>
            ) : (
              <Badge className='bg-amber-500/15 text-amber-200'>Invite required</Badge>
            )}
            {owner && <Badge variant='outline'>Owner</Badge>}
            {typeof memberCount === 'number' && (
              <span className='inline-flex items-center gap-1.5 rounded-2xl border border-white/5 bg-slate-800/50 px-3 py-1 text-xs font-bold text-slate-300'>
                <Users className='size-3.5 text-primary' />
                {memberCount.toLocaleString()}
              </span>
            )}
            {typeof channelCount === 'number' && (
              <span className='inline-flex items-center gap-1.5 rounded-2xl border border-white/5 bg-slate-800/50 px-3 py-1 text-xs font-bold text-slate-300'>
                <Hash className='size-3.5 text-primary' />
                {channelCount.toLocaleString()}
              </span>
            )}
          </div>
        </div>

        {!botPresent && (
          <Button className='rounded-full' render={<a href={botInviteUrl(id)} target='_blank' rel='noreferrer' />}>
            <Shield className='size-4' />
            Invite Aira
          </Button>
        )}
      </div>
    </div>
  );
}
