import { Terminal } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { BotCommand } from '@/lib/commands';

type CommandDetailDialogProps = {
  command: BotCommand | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function CommandDetailDialog({ command, open, onOpenChange }: CommandDetailDialogProps) {
  if (!command) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg border-border/60 bg-card/95 backdrop-blur-xl">
        <DialogHeader>
          <div className="flex items-center gap-2 text-primary">
            <Terminal className="size-4" />
            <span className="text-xs font-medium tracking-widest uppercase">Command</span>
          </div>
          <DialogTitle className="font-mono text-xl">/{command.name}</DialogTitle>
          <p className="font-mono text-xs text-muted-foreground">{command.usage}</p>
        </DialogHeader>

        <DialogDescription className="sr-only">{command.description}</DialogDescription>
        <p className="text-sm leading-relaxed text-muted-foreground">{command.description}</p>

        {command.howToUse && (
          <div className="rounded-2xl border border-primary/20 bg-primary/10 p-4">
            <p className="text-xs font-semibold tracking-wider text-primary uppercase">How to use</p>
            <p className="mt-2 text-sm leading-relaxed text-foreground/90">{command.howToUse}</p>
          </div>
        )}

        {command.permission && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>Requires:</span>
            <Badge variant="secondary">{command.permission}</Badge>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
