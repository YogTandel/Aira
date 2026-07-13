import { Link } from 'react-router-dom';
import { ChevronDown, HelpCircle, LogOut, Settings } from 'lucide-react';

import airaLogo from '@/assets/Aira.png';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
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
        'flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border/50 bg-card/40 px-4 backdrop-blur-md',
        className,
      )}
    >
      <Link to='/dashboard' className='flex items-center gap-2'>
        <img src={airaLogo} alt={SITE.name} className='size-8 rounded-full ring-1 ring-primary/40' />
        <span className='text-sm font-semibold tracking-[0.18em] text-foreground/90'>
          {SITE.name.toUpperCase()}
        </span>
      </Link>

      <div className='flex items-center gap-2'>
        <Button
          variant='ghost'
          size='sm'
          className='hidden rounded-full text-muted-foreground sm:inline-flex'
          render={<a href={SITE.discordInvite} target='_blank' rel='noreferrer' />}
        >
          <HelpCircle data-icon='inline-start' />
          Support
        </Button>

        {user && (
          <div className='flex items-center gap-1.5'>
            <ChevronDown className='size-3.5 text-muted-foreground' aria-hidden />
            <DropdownMenu>
              <DropdownMenuTrigger
                className={cn(
                  'inline-flex items-center gap-2 rounded-full bg-primary px-1.5 py-1 pr-2.5',
                  'text-primary-foreground shadow-md shadow-primary/25 outline-none',
                  'ring-offset-background transition hover:bg-primary/90',
                  'focus-visible:ring-2 focus-visible:ring-ring',
                )}
              >
                <Avatar className='size-8 ring-2 ring-primary-foreground/20'>
                  <AvatarImage src={user.avatarUrl} alt={user.globalName || user.username} />
                  <AvatarFallback className='bg-primary-foreground/20 text-xs'>
                    {(user.globalName || user.username).slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <Settings className='size-4 opacity-90' />
              </DropdownMenuTrigger>
              <DropdownMenuContent align='end' className='w-52'>
                <div className='px-2 py-1.5'>
                  <p className='truncate text-sm font-medium'>
                    {user.globalName || user.username}
                  </p>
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
          </div>
        )}
      </div>
    </header>
  );
}
