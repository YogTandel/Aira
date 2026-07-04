import { motion } from 'motion/react';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { SITE } from '@/lib/site';

const sections = [
  {
    title: '1. Overview',
    body: `This Privacy Policy explains how ${SITE.name} ("we", "the Bot") handles information when you use our Discord application and this website.`,
  },
  {
    title: '2. Information We Collect',
    body: 'When you use the Bot, we may process Discord user IDs, guild (server) IDs, channel IDs, message content required for commands (e.g. song queries), and command usage logs needed to operate features such as moderation, music, and logging.',
  },
  {
    title: '3. How We Use Information',
    body: 'We use this data to provide bot functionality, improve reliability, enforce rules, respond to abuse, and maintain security. We do not sell your personal information.',
  },
  {
    title: '4. Data Storage',
    body: 'Certain settings (e.g. server configuration, playlists, favorites) may be stored in our databases to persist features across restarts. Logs may be retained for a limited period for debugging and security.',
  },
  {
    title: '5. Third-Party Services',
    body: 'The Bot may send queries to third-party APIs (Discord, Spotify, YouTube/Lavalink, hosting providers). Those services have their own privacy policies governing how they handle data.',
  },
  {
    title: '6. Data Sharing',
    body: 'We do not share personal data with third parties except as needed to operate the service (e.g. hosting, database providers) or when required by law.',
  },
  {
    title: '7. Your Rights',
    body: 'Depending on your region, you may have rights to access, correct, or delete personal data we hold. Contact us at the email below to make a request.',
  },
  {
    title: '8. Children',
    body: 'The Bot is not directed at children under 13. We do not knowingly collect data from children below Discord’s minimum age requirements.',
  },
  {
    title: '9. Security',
    body: 'We implement reasonable measures to protect stored data. No method of transmission or storage is 100% secure.',
  },
  {
    title: '10. Changes',
    body: 'We may update this policy from time to time. Material changes will be reflected by updating the date below.',
  },
  {
    title: '11. Contact',
    body: `Privacy questions or data requests: ${SITE.supportEmail}`,
  },
];

export function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="mb-8 space-y-3"
      >
        <Badge variant="outline">Legal</Badge>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Privacy Policy</h1>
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
