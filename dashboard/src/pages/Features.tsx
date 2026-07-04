import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FEATURES } from '@/lib/features';
import { TOTAL_COMMANDS } from '@/lib/commands';
import { SITE } from '@/lib/site';

export function FeaturesPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="mb-12 text-center"
      >
        <Badge variant="outline" className="mb-4 border-primary/30 text-primary">
          Features
        </Badge>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
          Everything your server needs
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-muted-foreground">
          {SITE.name} packs moderation, music, security, and utility into one polished experience —
          with {TOTAL_COMMANDS}+ commands ready to use.
        </p>
      </motion.div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((feature, index) => (
          <motion.div
            key={feature.title}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: index * 0.06 }}
          >
            <Card className="group h-full border-border/40 bg-card/60 transition-colors hover:border-primary/30 hover:bg-card/90">
              <CardHeader className="gap-4">
                <div className="flex size-11 items-center justify-center rounded-2xl bg-primary/15 text-primary ring-1 ring-primary/20 transition-transform group-hover:scale-105">
                  <feature.icon className="size-5" />
                </div>
                <CardTitle className="text-lg">{feature.title}</CardTitle>
                <CardDescription className="text-sm leading-relaxed">
                  {feature.description}
                </CardDescription>
              </CardHeader>
            </Card>
          </motion.div>
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.45 }}
        className="mt-16 flex flex-col items-center gap-4 text-center"
      >
        <p className="text-muted-foreground">Explore the full command library</p>
        <Button size="lg" className="rounded-full" render={<Link to="/commands" />}>
          View Commands
          <ArrowRight data-icon="inline-end" />
        </Button>
      </motion.div>
    </div>
  );
}
