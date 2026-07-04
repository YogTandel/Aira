import { Link, Outlet } from 'react-router-dom';
import { motion } from 'motion/react';

import { SiteNav } from '@/components/layout/SiteNav';
import { Separator } from '@/components/ui/separator';
import { SITE } from '@/lib/site';

export function SiteLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteNav />

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-border/40">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} {SITE.name}. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <Link to="/terms" className="text-muted-foreground hover:text-primary">
              Terms of Service
            </Link>
            <Separator orientation="vertical" className="hidden h-4 sm:block" />
            <Link to="/privacy" className="text-muted-foreground hover:text-primary">
              Privacy Policy
            </Link>
          </div>
        </div>
      </footer>

      <motion.div
        aria-hidden
        className="pointer-events-none fixed -top-32 left-1/2 -z-10 h-64 w-lg -translate-x-1/2 rounded-full bg-primary/20 blur-3xl"
        animate={{ opacity: [0.35, 0.65, 0.35], scale: [1, 1.06, 1] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
      />
    </div>
  );
}
