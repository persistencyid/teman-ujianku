import { BookOpen, Compass, GraduationCap, Rocket, Sparkles, Star } from 'lucide-react';
import type { AvatarId } from '../types/domain';

interface AvatarBadgeProps {
  avatar: AvatarId;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const AVATAR_CONFIG: Record<
  AvatarId,
  { bg: string; fg: string; border: string; label: string; Icon: typeof Rocket }
> = {
  rocket: {
    bg: 'bg-blue-100',
    fg: 'text-blue-700',
    border: 'border-blue-300',
    label: 'Roket Belajar',
    Icon: Rocket,
  },
  owl: {
    bg: 'bg-purple-100',
    fg: 'text-purple-700',
    border: 'border-purple-300',
    label: 'Toga Pintar',
    Icon: GraduationCap,
  },
  star: {
    bg: 'bg-amber-100',
    fg: 'text-amber-700',
    border: 'border-amber-300',
    label: 'Bintang Ceria',
    Icon: Star,
  },
  compass: {
    bg: 'bg-emerald-100',
    fg: 'text-emerald-700',
    border: 'border-emerald-300',
    label: 'Penjelajah',
    Icon: Compass,
  },
  book: {
    bg: 'bg-rose-100',
    fg: 'text-rose-700',
    border: 'border-rose-300',
    label: 'Kutu Buku',
    Icon: BookOpen,
  },
};

export const AVATAR_OPTIONS: Array<{ id: AvatarId; label: string }> = Object.entries(
  AVATAR_CONFIG
).map(([id, cfg]) => ({
  id: id as AvatarId,
  label: cfg.label,
}));

export function AvatarBadge({ avatar, size = 'md', className = '' }: AvatarBadgeProps) {
  const cfg = AVATAR_CONFIG[avatar] ?? AVATAR_CONFIG.star;
  const Icon = cfg.Icon;
  const dims =
    size === 'sm'
      ? 'w-9 h-9 rounded-xl'
      : size === 'lg'
        ? 'w-14 h-14 rounded-2xl'
        : 'w-11 h-11 rounded-2xl';
  const iconSize = size === 'sm' ? 18 : size === 'lg' ? 26 : 22;

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center border-2 ${cfg.bg} ${cfg.fg} ${cfg.border} ${dims} ${className}`}
      aria-hidden="true"
    >
      <Icon size={iconSize} strokeWidth={2.2} />
    </span>
  );
}

export function BrandLogoMark({ size = 24 }: { size?: number }) {
  return (
    <span
      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border-2 border-blue-700 bg-blue-600 text-white shadow-[0_3px_0_0_#1D4ED8]"
      aria-hidden="true"
    >
      <Sparkles size={size - 2} strokeWidth={2.2} />
    </span>
  );
}
