import { Link, NavLink } from 'react-router-dom';
import { Code2, LayoutDashboard, LogIn, Mail } from 'lucide-react';

import airaLogo from '@/assets/Aira.png';
import { Button } from '@/components/ui/button';
import { SITE } from '@/lib/site';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { to: '/', label: 'Home', end: true },
  { to: '/features', label: 'Features' },
  { to: '/commands', label: 'Commands' },
  { to: '/terms', label: 'Terms' },
  { to: '/privacy', label: 'Privacy' },
] as const;

export function SiteNav() {
  return (
    <header className='sticky top-0 z-50 px-4 pt-4 sm:px-6'>
      <div className='mx-auto flex max-w-6xl items-center justify-between gap-3 rounded-full border border-border/50 bg-card/70 px-3 py-2 shadow-lg shadow-primary/5 backdrop-blur-xl sm:gap-4 sm:px-4'>
        <Link to='/' className='flex shrink-0 items-center gap-2.5 pl-1'>
          <img
            src={airaLogo}
            alt={SITE.name}
            className='size-8 rounded-full ring-1 ring-primary/40'
          />
          <span className='hidden text-sm font-semibold tracking-[0.2em] sm:inline'>
            {SITE.name.toUpperCase()}
          </span>
        </Link>

        <nav className='hidden items-center gap-1 lg:flex'>
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={'end' in item ? item.end : false}
              className={({ isActive }) =>
                cn(
                  'relative px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground',
                  isActive && 'text-foreground',
                )
              }
            >
              {({ isActive }) => (
                <>
                  {item.label}
                  {isActive && (
                    <span className='absolute inset-x-2 -bottom-0.5 h-0.5 rounded-full bg-primary' />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className='flex items-center gap-1.5 sm:gap-2'>
          <Button
            variant='ghost'
            size='sm'
            className='hidden rounded-full sm:inline-flex'
            render={<a href={SITE.discordInvite} target='_blank' rel='noreferrer' />}
          >
            <LogIn data-icon='inline-start' />
            Support
          </Button>
          <Button
            variant='outline'
            size='sm'
            className='hidden rounded-full md:inline-flex'
            render={<a href={`mailto:${SITE.supportEmail}`} />}
          >
            <Mail data-icon='inline-start' />
            Contact
          </Button>
          <Button
            variant='outline'
            size='sm'
            className='rounded-full'
            render={<Link to='/dashboard' />}
          >
            <LayoutDashboard data-icon='inline-start' />
            Dashboard
          </Button>
          <Button
            size='sm'
            className='rounded-full bg-primary text-primary-foreground hover:bg-primary/90'
            render={<a href={SITE.discordInvite} target='_blank' rel='noreferrer' />}
          >
            <Code2 data-icon='inline-start' />
            Invite
          </Button>
        </div>
      </div>
    </header>
  );
}
