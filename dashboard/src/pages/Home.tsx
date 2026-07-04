import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';

import airaHero from '@/assets/Aira.png';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FEATURES } from '@/lib/features';
import { TOTAL_COMMANDS } from '@/lib/commands';
import { SITE } from '@/lib/site';

const fadeUp = {
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
};

export function HomePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
      <section className="grid items-center gap-12 py-12 lg:grid-cols-2 lg:gap-16 lg:py-20">
        <motion.div {...fadeUp} transition={{ duration: 0.5 }} className="space-y-6">
          <Badge variant="outline" className="border-primary/30 text-primary">
            Discord Bot
          </Badge>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
            Power your server with{' '}
            <span className="bg-linear-to-r from-primary to-purple-300 bg-clip-text text-transparent">
              {SITE.name}
            </span>
          </h1>
          <p className="max-w-xl text-lg text-muted-foreground">{SITE.description}</p>
          <div className="flex flex-wrap gap-3">
            <Button
              size="lg"
              className="rounded-full"
              render={<a href={SITE.discordInvite} target="_blank" rel="noreferrer" />}
            >
              Add to Discord
            </Button>
            <Button size="lg" variant="outline" className="rounded-full" render={<Link to="/commands" />}>
              Browse Commands
              <ArrowRight data-icon="inline-end" />
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">
            <span className="font-semibold text-foreground">{TOTAL_COMMANDS}+</span> commands ·
            Music · Moderation · Security
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="relative mx-auto w-full max-w-md lg:max-w-none"
        >
          <div className="absolute inset-0 rounded-4xl bg-primary/25 blur-3xl" />
          <img
            src={airaHero}
            alt={`${SITE.name} mascot`}
            className="relative w-full rounded-4xl shadow-2xl ring-1 ring-primary/40"
          />
        </motion.div>
      </section>

      <section id="features" className="space-y-8 pt-8">
        <motion.div
          {...fadeUp}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="text-center"
        >
          <h2 className="text-2xl font-semibold sm:text-3xl">Built for real servers</h2>
          <p className="mx-auto mt-2 max-w-2xl text-muted-foreground">
            Moderation, music, security, and utilities — one bot, zero clutter.
          </p>
        </motion.div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.4, delay: index * 0.06 }}
            >
              <Card className="group h-full border-border/40 bg-card/60 transition-colors hover:border-primary/30 hover:bg-card/90">
                <CardHeader className="gap-4">
                  <div className="flex size-11 items-center justify-center rounded-2xl bg-primary/15 text-primary ring-1 ring-primary/20 transition-transform group-hover:scale-105">
                    <feature.icon className="size-5" />
                  </div>
                  <CardTitle className="text-lg">{feature.title}</CardTitle>
                  <CardDescription className="leading-relaxed">{feature.description}</CardDescription>
                </CardHeader>
              </Card>
            </motion.div>
          ))}
        </div>

        <div className="flex justify-center pt-4">
          <Button variant="outline" className="rounded-full" render={<Link to="/features" />}>
            See all features
            <ArrowRight data-icon="inline-end" />
          </Button>
        </div>
      </section>
    </div>
  );
}
