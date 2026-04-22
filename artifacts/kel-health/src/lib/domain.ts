import { Brain, Activity, Apple, Compass, Users, type LucideIcon } from 'lucide-react';
import type { DomainKey } from './store';

export const DOMAIN_ICON: Record<DomainKey, LucideIcon> = {
  mind: Brain,
  body: Activity,
  nutrition: Apple,
  spirit: Compass,
  community: Users,
};

export const DOMAIN_THEME: Record<DomainKey, { fg: string; bg: string; ring: string; bar: string }> = {
  mind: {
    fg: 'text-indigo-700',
    bg: 'bg-indigo-50',
    ring: 'ring-indigo-200',
    bar: 'bg-indigo-500',
  },
  body: {
    fg: 'text-emerald-700',
    bg: 'bg-emerald-50',
    ring: 'ring-emerald-200',
    bar: 'bg-emerald-500',
  },
  nutrition: {
    fg: 'text-amber-700',
    bg: 'bg-amber-50',
    ring: 'ring-amber-200',
    bar: 'bg-amber-500',
  },
  spirit: {
    fg: 'text-[#a44a32]',
    bg: 'bg-[#fbe9e1]',
    ring: 'ring-[#f0c9b5]',
    bar: 'bg-[#a44a32]',
  },
  community: {
    fg: 'text-rose-700',
    bg: 'bg-rose-50',
    ring: 'ring-rose-200',
    bar: 'bg-rose-500',
  },
};

export const scoreColor = (score: number) => {
  if (score < 40) return { text: 'text-red-700', bg: 'bg-red-50', bar: 'bg-red-500', label: 'Needs support' };
  if (score < 60) return { text: 'text-amber-700', bg: 'bg-amber-50', bar: 'bg-amber-500', label: 'Building' };
  return { text: 'text-emerald-700', bg: 'bg-emerald-50', bar: 'bg-emerald-500', label: 'Thriving' };
};

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

export const formatRelative = (iso: string) => {
  const diff = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 0) return `In ${Math.abs(days)} day${Math.abs(days) === 1 ? '' : 's'}`;
  if (days < 30) return `${days} day${days === 1 ? '' : 's'} ago`;
  const months = Math.floor(days / 30);
  return `${months} month${months === 1 ? '' : 's'} ago`;
};
