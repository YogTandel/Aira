import { motion } from 'motion/react';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { SITE } from '@/lib/site';

const sections = [
  {
    title: '1. Acceptance of Terms',
    body: `By inviting or using ${SITE.name} ("the Bot") on Discord, you agree to these Terms of Service. If you do not agree, do not use the Bot.`,
  },
  {
    title: '2. Description of Service',
    body: `${SITE.name} is a Discord application that provides music playback, moderation, utility commands, logging, and related features. Features may change, be added, or removed at any time without prior notice.`,
  },
  {
    title: '3. Eligibility',
    body: 'You must comply with Discord’s Terms of Service and Community Guidelines. You must be at least 13 years old (or the minimum age required in your region) to use Discord and this Bot.',
  },
  {
    title: '4. Acceptable Use',
    body: 'You may not use the Bot to harass others, violate laws, infringe intellectual property, spam, exploit bugs, or attempt to disrupt the service. We may restrict or remove access for abuse or violations.',
  },
  {
    title: '5. Server Administrator Responsibilities',
    body: 'Server owners and administrators are responsible for how the Bot is configured and used in their communities, including permissions granted to the Bot and content played through music features.',
  },
  {
    title: '6. Third-Party Services',
    body: 'The Bot may interact with third-party platforms (e.g. Spotify, YouTube via Lavalink) for search and playback. Your use of those features is also subject to the respective third-party terms.',
  },
  {
    title: '7. Availability',
    body: 'We strive for reliable uptime but do not guarantee uninterrupted service. Maintenance, updates, or outages may occur.',
  },
  {
    title: '8. Limitation of Liability',
    body: `${SITE.name} is provided "as is" without warranties. To the fullest extent permitted by law, we are not liable for indirect, incidental, or consequential damages arising from use of the Bot.`,
  },
  {
    title: '9. Changes',
    body: 'We may update these Terms at any time. Continued use after changes constitutes acceptance. The "Last updated" date below reflects the latest revision.',
  },
  {
    title: '10. Contact',
    body: `Questions about these Terms: ${SITE.supportEmail}`,
  },
];

export function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="mb-8 space-y-3"
      >
        <Badge variant="outline">Legal</Badge>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Terms of Service</h1>
        <p className="text-sm text-muted-foreground">Last updated: {SITE.lastUpdated}</p>
      </motion.div>

      <div className="space-y-4">
        {sections.map((section, index) => (
          <motion.div
            key={section.title}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: index * 0.04 }}
          >
            <Card className="border-border/60 bg-card/80">
              <CardHeader>
                <CardTitle className="text-base">{section.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed text-muted-foreground">{section.body}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
