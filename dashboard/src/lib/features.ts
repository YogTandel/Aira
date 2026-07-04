import type { LucideIcon } from 'lucide-react';
import {
  BarChart3,
  MessageSquare,
  Mic2,
  Shield,
  Sparkles,
  UserPlus,
} from 'lucide-react';

export type Feature = {
  icon: LucideIcon;
  title: string;
  description: string;
};

export const FEATURES: Feature[] = [
  {
    icon: Shield,
    title: 'Advanced Moderation',
    description:
      'Auto-mod, raid protection, jail, antinuke, and detailed audit logs to keep your community safe.',
  },
  {
    icon: Mic2,
    title: 'Music System',
    description:
      'Crystal-clear playback with Spotify search, queues, filters, bass boost, and a live music panel.',
  },
  {
    icon: Sparkles,
    title: 'Customization',
    description:
      'Per-server bot profiles, themes, nicknames, and avatars that match your server identity.',
  },
  {
    icon: MessageSquare,
    title: 'Logging & Utility',
    description:
      'Server logging setup, snipe, AFK, user info, and everyday tools your mods actually use.',
  },
  {
    icon: BarChart3,
    title: 'Temp Voice',
    description:
      'Join-to-create voice channels with owner controls, waiting rooms, and a polished panel UI.',
  },
  {
    icon: UserPlus,
    title: 'Security Suite',
    description:
      'Whitelist, extra owners, jail system, and antinuke layers to protect high-traffic servers.',
  },
];
