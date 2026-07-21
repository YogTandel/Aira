import type { InputHTMLAttributes, ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';

export function ToggleSwitch({
  label,
  description,
  checked,
  onCheckedChange,
  disabled,
  className,
}: {
  label?: ReactNode;
  description?: ReactNode;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/30 p-4',
        className,
      )}
    >
      {(label || description) && (
        <div className='flex flex-col'>
          {label && <span className='text-sm font-bold text-slate-200'>{label}</span>}
          {description && (
            <span className='mt-0.5 text-[11px] font-medium text-slate-500 italic'>{description}</span>
          )}
        </div>
      )}
      <Switch checked={checked} onCheckedChange={(v) => onCheckedChange(Boolean(v))} disabled={disabled} />
    </div>
  );
}

export type DropdownOption = { value: string; label: string };

export function DropdownSelect({
  label,
  value,
  onValueChange,
  options,
  placeholder = 'Select…',
  allowNone = true,
  disabled,
  className,
}: {
  label?: ReactNode;
  value: string;
  onValueChange: (value: string) => void;
  options: DropdownOption[];
  placeholder?: string;
  allowNone?: boolean;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <div className={cn('space-y-2', className)}>
      {label && <label className='pl-1 text-xs font-black tracking-widest text-slate-500 uppercase'>{label}</label>}
      <div className='relative'>
        <select
          className='h-12 w-full appearance-none rounded-xl border border-slate-800 bg-slate-900/50 px-4 pr-9 text-sm text-slate-200 outline-none transition focus-visible:border-primary/40 focus-visible:ring-2 focus-visible:ring-primary/20 disabled:opacity-60'
          value={value}
          disabled={disabled}
          onChange={(e) => onValueChange(e.target.value)}
        >
          {allowNone && <option value=''>{placeholder}</option>}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown className='pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-slate-500' />
      </div>
    </div>
  );
}

export function FormInput({
  label,
  icon: Icon,
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label?: ReactNode; icon?: React.ElementType }) {
  return (
    <div className='w-full space-y-2'>
      {label && <label className='pl-1 text-xs font-black tracking-widest text-slate-500 uppercase'>{label}</label>}
      <div className='group relative'>
        {Icon && (
          <Icon className='absolute top-1/2 left-4 size-4 -translate-y-1/2 text-slate-500 transition-colors group-focus-within:text-primary' />
        )}
        <Input
          className={cn(
            'h-12 rounded-xl border-slate-800 bg-slate-900/50 focus-visible:ring-primary/20',
            Icon && 'pl-12',
            className,
          )}
          {...props}
        />
      </div>
    </div>
  );
}
