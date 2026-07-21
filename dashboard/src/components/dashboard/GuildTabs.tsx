import { NavLink } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';

import { cn } from '@/lib/utils';

export type GuildTabItem = {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
};

export function GuildTabs({ base, items }: { base: string; items: GuildTabItem[] }) {
  return (
    <div className='no-scrollbar mb-8 flex gap-2 overflow-x-auto rounded-2xl border border-slate-800 bg-[#141B2D]/60 p-2'>
      {items.map((item) => {
        const Icon = item.icon;
        const to = item.to ? `${base}/${item.to}` : base;
        return (
          <NavLink
            key={item.label}
            to={to}
            end={item.end}
            className={({ isActive }) =>
              cn(
                'flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-[13px] font-bold whitespace-nowrap transition-all duration-200',
                isActive
                  ? 'bg-red-500/10 text-red-500 shadow-[0_0_20px_rgba(239,68,68,0.1)] ring-1 ring-red-500/20'
                  : 'text-slate-400 hover:bg-white/[0.03] hover:text-slate-200',
              )
            }
          >
            <Icon className='size-4' />
            {item.label}
          </NavLink>
        );
      })}
    </div>
  );
}
