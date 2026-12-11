export function formatCurrency(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  }).format(date);
}

export function formatDateParts(iso: string): { month: string; day: string; time: string } {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return { month: 'TBD', day: '--', time: iso };
  }
  return {
    month: new Intl.DateTimeFormat('en-US', { month: 'short' }).format(date).toUpperCase(),
    day: new Intl.DateTimeFormat('en-US', { day: '2-digit' }).format(date),
    time: new Intl.DateTimeFormat('en-US', {
      weekday: 'short',
      hour: 'numeric',
      minute: '2-digit'
    }).format(date)
  };
}

export function toDateTimeLocalValue(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export interface CategoryTheme {
  badge: string;
  artwork: string;
  accentBar: string;
}

const CATEGORY_THEMES: Record<string, CategoryTheme> = {
  concert: {
    badge: 'border-fuchsia-300/35 bg-fuchsia-500/20 text-fuchsia-100',
    artwork: 'from-fuchsia-600/45 via-rose-500/30 to-amber-500/30',
    accentBar: 'from-fuchsia-400 to-amber-300'
  },
  conference: {
    badge: 'border-sky-300/35 bg-sky-500/20 text-sky-100',
    artwork: 'from-sky-500/45 via-indigo-500/35 to-cyan-400/25',
    accentBar: 'from-sky-400 to-cyan-300'
  },
  sports: {
    badge: 'border-emerald-300/35 bg-emerald-500/20 text-emerald-100',
    artwork: 'from-emerald-500/45 via-teal-500/30 to-lime-400/25',
    accentBar: 'from-emerald-400 to-lime-300'
  },
  theatre: {
    badge: 'border-amber-300/35 bg-amber-500/20 text-amber-100',
    artwork: 'from-amber-500/45 via-orange-500/30 to-rose-500/30',
    accentBar: 'from-amber-300 to-rose-400'
  }
};

const DEFAULT_THEME: CategoryTheme = {
  badge: 'border-white/25 bg-white/10 text-slate-100',
  artwork: 'from-slate-500/35 via-indigo-500/25 to-sky-500/20',
  accentBar: 'from-slate-300 to-sky-300'
};

export function getCategoryTheme(category: string): CategoryTheme {
  return CATEGORY_THEMES[category.toLowerCase()] ?? DEFAULT_THEME;
}

export function getCategoryBadgeClass(category: string): string {
  return getCategoryTheme(category).badge;
}
