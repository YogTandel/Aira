import type { LucideIcon } from 'lucide-react';

import { cn } from '@/lib/utils';

export function MetricCard({
  name,
  value,
  icon: Icon,
  description,
  trend,
  className,
}: {
  name: string;
  value: string | number;
  icon: LucideIcon;
  description?: string;
  trend?: { value: string; isUp: boolean };
  className?: string;
}) {
  return (
    <div
      className={cn(
        'group relative overflow-hidden rounded-3xl border border-slate-800 bg-[#141B2D] p-6 shadow-xl shadow-black/20 transition-all hover:border-primary/50 hover:shadow-primary/5',
        className,
      )}
    >
      <div className='relative z-10 flex items-center justify-between'>
        <div>
          <p className='text-xs font-black tracking-widest text-slate-500 uppercase'>{name}</p>
          <div className='mt-1 flex items-baseline gap-2'>
            <p className='font-outfit text-3xl font-black tracking-tighter text-white'>{value}</p>
            {trend && (
              <span
                className={cn(
                  'rounded-lg px-1.5 py-0.5 text-[10px] font-black',
                  trend.isUp ? 'bg-emerald-500/10 text-emerald-500' : 'bg-red-500/10 text-red-500',
                )}
              >
                {trend.isUp ? '+' : ''}
                {trend.value}
              </span>
            )}
          </div>
          {description && <p className='mt-2 text-[10px] font-medium text-slate-500 italic'>{description}</p>}
        </div>
        <div className='rounded-2xl border border-white/5 bg-slate-800/50 p-4 transition-all group-hover:scale-110 group-hover:bg-primary/10'>
          <Icon className='size-6 text-primary' />
        </div>
      </div>

      <div className='absolute bottom-0 left-0 h-1 w-full bg-gradient-to-r from-primary/50 to-transparent opacity-0 transition-opacity group-hover:opacity-100' />
      <div className='absolute -right-8 -bottom-8 size-24 rounded-full bg-primary/5 opacity-0 blur-3xl transition-opacity group-hover:opacity-100' />
    </div>
  );
}
