import { Link } from 'react-router-dom';
import { Bot, ChevronRight, Hash, Shield, Users } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

function guildInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
}

export function ServerCard({
  id,
  name,
  iconUrl,
  memberCount,
  isActive = true,
  owner,
  className,
}: {
  id: string;
  name: string;
  iconUrl?: string | null;
  memberCount?: number;
  isActive?: boolean;
  owner?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex h-full flex-col overflow-hidden rounded-[40px] border border-slate-800 bg-[#141B2D] shadow-2xl shadow-black/40 transition-all duration-500 group hover:border-primary/50 hover:shadow-primary/10',
        className,
      )}
    >
      <div className='grow p-8'>
        <div className='mb-8 flex items-start justify-between'>
          <div className='relative'>
            {iconUrl ? (
              <img
                src={iconUrl}
                alt={name}
                className='size-20 rounded-3xl border-4 border-slate-800 object-cover shadow-2xl transition-transform duration-500 group-hover:scale-105'
              />
            ) : (
              <div className='flex size-20 items-center justify-center rounded-3xl border-4 border-slate-800 bg-primary/20 text-3xl font-black text-primary shadow-2xl transition-transform duration-500 group-hover:scale-105'>
                {guildInitials(name) || name.charAt(0)}
              </div>
            )}
            {isActive && (
              <div
                className='absolute -right-1 -bottom-1 size-5 animate-pulse rounded-full border-4 border-[#141B2D] bg-emerald-500 shadow-lg'
                title='Online'
              />
            )}
          </div>

          <div className='flex flex-col items-end text-right'>
            <span className='mb-1 text-[10px] font-black tracking-[0.2em] text-slate-500 uppercase opacity-50'>
              ID Reference
            </span>
            <span className='max-w-[140px] truncate rounded-xl border border-white/5 bg-black/20 px-3 py-1.5 font-mono text-[11px] font-bold text-slate-400'>
              {id}
            </span>
          </div>
        </div>

        <div>
          <h3 className='truncate font-outfit text-2xl font-black tracking-tight text-white transition-colors group-hover:text-primary'>
            {name}
          </h3>
          <div className='mt-6 flex flex-wrap items-center gap-4'>
            {typeof memberCount === 'number' && (
              <div className='flex items-center gap-2 rounded-2xl border border-white/5 bg-slate-800/50 px-4 py-2 shadow-inner'>
                <Users className='size-4 text-primary' />
                <span className='text-xs font-black tabular-nums text-slate-200'>
                  {memberCount.toLocaleString()}
                </span>
              </div>
            )}
            <div className='flex items-center gap-2 rounded-2xl border border-white/5 bg-slate-800/50 px-4 py-2'>
              {isActive ? (
                <>
                  <Bot className='size-4 text-slate-500' />
                  <span className='text-[10px] font-black tracking-widest text-slate-400 uppercase'>Managed</span>
                </>
              ) : (
                <>
                  <Shield className='size-4 text-amber-400' />
                  <span className='text-[10px] font-black tracking-widest text-amber-300 uppercase'>
                    Invite required
                  </span>
                </>
              )}
            </div>
            {owner && (
              <div className='flex items-center gap-2 rounded-2xl border border-white/5 bg-slate-800/50 px-4 py-2'>
                <Hash className='size-4 text-slate-500' />
                <span className='text-[10px] font-black tracking-widest text-slate-400 uppercase'>Owner</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className='border-t border-slate-800/50 bg-slate-900/40 px-8 py-6 transition-all group-hover:bg-primary/5'>
        {isActive ? (
          <Button
            className='w-full justify-between rounded-2xl border-slate-700 py-7 text-xs font-black tracking-tighter uppercase group/btn'
            variant='secondary'
            render={<Link to={`/dashboard/${id}`} />}
          >
            <span>Access Dashboard</span>
            <ChevronRight className='size-4 transition-transform group-hover/btn:translate-x-1' />
          </Button>
        ) : (
          <Button
            className='w-full justify-between rounded-2xl border-slate-700 py-7 text-xs font-black tracking-tighter uppercase group/btn'
            variant='secondary'
            render={<Link to={`/dashboard/${id}`} />}
          >
            <span>Invite Aira</span>
            <ChevronRight className='size-4 transition-transform group-hover/btn:translate-x-1' />
          </Button>
        )}
      </div>
    </div>
  );
}
