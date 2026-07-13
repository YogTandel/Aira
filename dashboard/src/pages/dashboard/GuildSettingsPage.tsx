import { Settings2 } from 'lucide-react';

import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export function GuildSettingsPage() {
  return (
    <div className='px-4 py-8 sm:px-6'>
      <div className='mb-6 flex items-center gap-2'>
        <Settings2 className='size-5 text-primary' />
        <h1 className='text-2xl font-bold tracking-tight'>Settings</h1>
      </div>
      <Card className='border-border/50 bg-card/70'>
        <CardHeader>
          <CardTitle className='text-base'>Coming soon</CardTitle>
          <CardDescription>
            Module toggles, ticket panels, and music defaults will land here next.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
