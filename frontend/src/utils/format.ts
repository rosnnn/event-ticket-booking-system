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

export function toDateTimeLocalValue(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

const CATEGORY_STYLES: Record<string, string> = {
  concert: 'bg-violet-500/20 text-violet-200 border-violet-400/30',
  conference: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/30',
  sports: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30',
  theatre: 'bg-amber-500/20 text-amber-200 border-amber-400/30'
};

export function getCategoryBadgeClass(category: string): string {
  return (
    CATEGORY_STYLES[category.toLowerCase()] ??
    'bg-white/10 text-slate-200 border-white/20'
  );
}
