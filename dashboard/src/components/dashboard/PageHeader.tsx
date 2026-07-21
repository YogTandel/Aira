import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

import { cn } from '@/lib/utils';

export function PageHeader({
  title,
  description,
  icon: Icon,
  children,
  className,
}: {
  title: string;
  description?: ReactNode;
  icon?: LucideIcon;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('mb-8 flex flex-col justify-between gap-6 md:flex-row md:items-center', className)}>
      <div className='min-w-0'>
        <h1 className='flex items-center gap-3 font-outfit text-3xl font-black tracking-tight text-white'>
          {Icon && <Icon className='size-8 shrink-0 text-primary' />}
          {title}
        </h1>
        {description && (
          <p className='mt-1 font-medium text-slate-400 italic'>{description}</p>
        )}
      </div>
      {children && <div className='flex items-center gap-4'>{children}</div>}
    </div>
  );
}
