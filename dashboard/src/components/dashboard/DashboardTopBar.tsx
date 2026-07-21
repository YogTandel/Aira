import { Link } from 'react-router-dom';
import { HelpCircle, LogOut, Menu, Settings } from 'lucide-react';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/context/AuthContext';
import { SITE } from '@/lib/site';
import { cn } from '@/lib/utils';

export function DashboardTopBar({
  className,
  onMenuClick,
}: {
  className?: string;
  onMenuClick?: () => void;
}) {
  const { user, logout } = useAuth();

  return (
    <header
      className={cn(
        'glass sticky top-4 z-30 mx-4 mt-4 mb-6 flex h-20 items-center justify-between rounded-[2rem] px-6 shadow-xl shadow-black/20 lg:mx-10 lg:px-8',
        className,
      )}
    >
      <button
        className='rounded-xl p-2 text-slate-400 transition-colors hover:bg-white/5 lg:hidden'
        onClick={onMenuClick}
      >
        <Menu className='size-6' />
      </button>

      <Link to='/dashboard' className='hidden items-center gap-2 lg:flex'>
        <p className='text-xs font-black tracking-[0.3em] text-slate-500 uppercase'>
          {SITE.name} Dashboard
        </p>
      </Link>

      <div className='flex items-center gap-4 sm:gap-6'>
        <a
          href={SITE.discordInvite}
          target='_blank'
          rel='noreferrer'
          className='hidden items-center gap-1.5 text-xs font-bold tracking-wide text-slate-400 transition hover:text-white sm:inline-flex'
        >
          <HelpCircle className='size-3.5' />
          SUPPORT
        </a>

        {user && (
          <>
            <div className='hidden h-8 w-px bg-white/5 sm:block' />
            <DropdownMenu>
              <DropdownMenuTrigger
                className={cn(
                  'inline-flex items-center gap-2 rounded-full bg-primary py-1 pl-1 pr-2.5',
                  'text-primary-foreground shadow-[0_0_24px_-6px] shadow-primary/60 outline-none',
                  'transition hover:brightness-110 focus-visible:ring-2 focus-visible:ring-ring',
                )}
              >
                <Avatar className='size-8 ring-2 ring-black/20'>
                  <AvatarImage src={user.avatarUrl} alt={user.globalName || user.username} />
                  <AvatarFallback className='bg-primary-foreground/15 text-xs'>
                    {(user.globalName || user.username).slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <Settings className='size-4 opacity-90' />
              </DropdownMenuTrigger>
              <DropdownMenuContent align='end' className='w-56'>
                <div className='px-2.5 py-2'>
                  <p className='truncate text-sm font-medium'>{user.globalName || user.username}</p>
                  <p className='truncate text-xs text-muted-foreground'>@{user.username}</p>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => logout()}
                  className='cursor-pointer text-destructive focus:text-destructive'
                >
                  <LogOut />
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        )}
      </div>
    </header>
  );
}
