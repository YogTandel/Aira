import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ChevronRight,
  Copy,
  LayoutGrid,
  List,
  Search,
  Terminal,
} from 'lucide-react';

import { CommandDetailDialog } from '@/components/commands/CommandDetailDialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import {
  COMMAND_CATEGORIES,
  POPULAR_TAGS,
  TOTAL_COMMANDS,
  type BotCommand,
  type CommandCategory,
} from '@/lib/commands';

type ViewMode = 'list' | 'grid';

function copyText(text: string) {
  void navigator.clipboard.writeText(text);
}

export function CommandsPage() {
  const [categoryId, setCategoryId] = useState(COMMAND_CATEGORIES[0].id);
  const [query, setQuery] = useState('');
  const [view, setView] = useState<ViewMode>('list');
  const [selected, setSelected] = useState<BotCommand | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const category = COMMAND_CATEGORIES.find((c) => c.id === categoryId) ?? COMMAND_CATEGORIES[0];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return category.commands;
    return category.commands.filter(
      (cmd) =>
        cmd.name.includes(q) ||
        cmd.description.toLowerCase().includes(q) ||
        cmd.usage.toLowerCase().includes(q),
    );
  }, [category, query]);

  const openCommand = (cmd: BotCommand) => {
    setSelected(cmd);
    setDialogOpen(true);
  };

  const selectCategory = (cat: CommandCategory) => {
    setCategoryId(cat.id);
    setQuery('');
  };

  const selectTag = (tag: string) => {
    const match = COMMAND_CATEGORIES.find((cat) =>
      cat.commands.some((cmd) => cmd.name === tag),
    );
    if (match) {
      setCategoryId(match.id);
      setQuery(tag);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="mb-10 text-center"
      >
        <Badge variant="outline" className="mb-4 border-primary/30 text-primary">
          Command Library
        </Badge>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
          {TOTAL_COMMANDS}+ Powerful Commands
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-muted-foreground">
          Every command Aira offers — organized by category, searchable, and ready to copy into
          Discord.
        </p>

        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {POPULAR_TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => selectTag(tag)}
              className="rounded-full border border-border/60 bg-card/60 px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
            >
              #{tag}
            </button>
          ))}
        </div>
      </motion.section>

      <div className="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="space-y-1 rounded-3xl border border-border/50 bg-card/50 p-2">
          {COMMAND_CATEGORIES.map((cat) => {
            const active = cat.id === categoryId;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => selectCategory(cat)}
                className={cn(
                  'flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors',
                  active
                    ? 'bg-primary/15 text-foreground ring-1 ring-primary/25'
                    : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground',
                )}
              >
                <cat.icon className={cn('size-4 shrink-0', active && 'text-primary')} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{cat.label}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {cat.commands.length} commands
                  </p>
                </div>
                {active && <ChevronRight className="size-4 shrink-0 text-primary" />}
              </button>
            );
          })}
        </aside>

        <section className="min-w-0 space-y-4">
          <Card className="border-border/50 bg-card/60">
            <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <div className="flex size-10 items-center justify-center rounded-2xl bg-primary/15 text-primary">
                  <category.icon className="size-5" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold">{category.label}</h2>
                  <p className="text-sm text-muted-foreground">{category.description}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex rounded-full border border-border/60 p-0.5">
                  <Button
                    variant={view === 'list' ? 'secondary' : 'ghost'}
                    size="icon-sm"
                    className="rounded-full"
                    onClick={() => setView('list')}
                    aria-label="List view"
                  >
                    <List className="size-4" />
                  </Button>
                  <Button
                    variant={view === 'grid' ? 'secondary' : 'ghost'}
                    size="icon-sm"
                    className="rounded-full"
                    onClick={() => setView('grid')}
                    aria-label="Grid view"
                  >
                    <LayoutGrid className="size-4" />
                  </Button>
                </div>
                <div className="relative min-w-[180px] flex-1 sm:max-w-xs">
                  <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search commands..."
                    className="pl-9"
                  />
                </div>
                <Badge variant="secondary" className="shrink-0 tabular-nums">
                  {filtered.length} / {category.commands.length}
                </Badge>
              </div>
            </CardContent>
          </Card>

          {view === 'list' ? (
            <div className="overflow-hidden rounded-3xl border border-border/50 bg-card/40">
              {filtered.map((cmd, index) => (
                <CommandRow
                  key={cmd.name}
                  command={cmd}
                  index={index}
                  onOpen={() => openCommand(cmd)}
                />
              ))}
              {filtered.length === 0 && <EmptyState />}
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {filtered.map((cmd, index) => (
                <CommandCard
                  key={cmd.name}
                  command={cmd}
                  index={index}
                  onOpen={() => openCommand(cmd)}
                />
              ))}
              {filtered.length === 0 && (
                <div className="col-span-full">
                  <EmptyState />
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      <CommandDetailDialog
        command={selected}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
      />
    </div>
  );
}

function CommandRow({
  command,
  index,
  onOpen,
}: {
  command: BotCommand;
  index: number;
  onOpen: () => void;
}) {
  return (
    <motion.button
      type="button"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: index * 0.02 }}
      onClick={onOpen}
      className="flex w-full items-center gap-4 border-b border-border/40 px-4 py-3.5 text-left transition-colors last:border-b-0 hover:bg-primary/5"
    >
      <span className="w-8 shrink-0 text-xs text-muted-foreground tabular-nums">
        #{String(index + 1).padStart(2, '0')}
      </span>
      <Terminal className="size-4 shrink-0 text-primary/70" />
      <div className="min-w-0 flex-1">
        <p className="font-mono text-sm font-semibold">/{command.name}</p>
        <p className="truncate text-sm text-muted-foreground">{command.description}</p>
      </div>
      <code className="hidden rounded-full bg-muted/60 px-3 py-1 font-mono text-xs text-muted-foreground sm:block">
        {command.usage}
      </code>
      <Button
        variant="ghost"
        size="icon-sm"
        className="shrink-0 rounded-full"
        onClick={(e) => {
          e.stopPropagation();
          copyText(command.usage);
        }}
        aria-label={`Copy ${command.name}`}
      >
        <Copy className="size-3.5" />
      </Button>
    </motion.button>
  );
}

function CommandCard({
  command,
  index,
  onOpen,
}: {
  command: BotCommand;
  index: number;
  onOpen: () => void;
}) {
  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.03 }}
      onClick={onOpen}
      className="rounded-3xl border border-border/50 bg-card/60 p-4 text-left transition-colors hover:border-primary/30 hover:bg-card/90"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="font-mono text-sm font-semibold">/{command.name}</p>
        <Button
          variant="ghost"
          size="icon-sm"
          className="rounded-full"
          onClick={(e) => {
            e.stopPropagation();
            copyText(command.usage);
          }}
          aria-label={`Copy ${command.name}`}
        >
          <Copy className="size-3.5" />
        </Button>
      </div>
      <p className="mb-4 text-sm text-muted-foreground">{command.description}</p>
      <code className="block rounded-2xl bg-muted/50 px-3 py-2 font-mono text-xs text-muted-foreground">
        {command.usage}
      </code>
    </motion.button>
  );
}

function EmptyState() {
  return (
    <p className="px-4 py-10 text-center text-sm text-muted-foreground">
      No commands match your search.
    </p>
  );
}
