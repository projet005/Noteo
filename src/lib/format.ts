import type { Lang } from './i18n';

/** Formate une date ISO en libellé localisé (ex. « 13 août 2026 »). */
export function formatDate(lang: Lang, iso: string | null | undefined): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-CA', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  } catch {
    return iso.slice(0, 10);
  }
}

/** Formate un nombre de crédits (1 → « 1 », 1.5 → « 1,5 » / « 1.5 »). */
export function formatCredits(lang: Lang, value: number): string {
  return new Intl.NumberFormat(lang === 'fr' ? 'fr-FR' : 'en-CA', {
    maximumFractionDigits: 1,
  }).format(value);
}
