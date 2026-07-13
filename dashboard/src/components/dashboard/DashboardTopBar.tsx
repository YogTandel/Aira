import { Link } from 'react-router-dom';
import { HelpCircle, LogOut, Settings } from 'lucide-react';

import airaLogo from '@/assets/Aira.png';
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

export function DashboardTopBar({ className }: { className?: string }) {
  const { user, logout } = useAuth();

  return (
    <header
      className={cn(
        'flex h-14 shrink-0 items-center justify-between gap-3 border-b border-white/5',
        'bg-[#0b0812]/90 px-4 backdrop-blur-xl sm:px-5',
        className,
      )}
    >
      <Link to='/dashboard' className='flex items-center gap-2.5'>
        <img
          src={airaLogo}
          alt={SITE.name}
          className='size-8 rounded-full ring-1 ring-primary/35'
        />
        <div className='leading-tight'>
          <p className='text-sm font-semibold tracking-[0.2em]'>{SITE.name.toUpperCase()}</p>
          <p className='hidden text-[10px] text-muted-foreground sm:block'>Dashboard</p>
        </div>
      </Link>

      <div className='flex items-center gap-3'>
        <a
          href={SITE.discordInvite}
          target='_blank'
          rel='noreferrer'
          className='hidden items-center gap-1.5 text-xs font-medium tracking-wide text-muted-foreground transition hover:text-foreground sm:inline-flex'
        >
          <HelpCircle className='size-3.5' />
          SUPPORT
        </a>

        {user && (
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
        )}
      </div>
    </header>
  );
}
