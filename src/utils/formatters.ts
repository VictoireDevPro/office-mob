import {
  format,
  formatDistanceToNow,
  isToday,
  isYesterday,
  parseISO,
} from 'date-fns';
import { fr, enUS } from 'date-fns/locale';

type SupportedLocale = 'fr' | 'en';

const locales = {
  fr,
  en: enUS,
};

/**
 * Format a date for display
 * @example formatDate('2024-02-05', 'fr') // '5 février 2024'
 */
export function formatDate(
  date: string | Date,
  locale: SupportedLocale = 'fr'
): string {
  const d = typeof date === 'string' ? parseISO(date) : date;
  return format(d, 'd MMMM yyyy', { locale: locales[locale] });
}

/**
 * Format a date and time
 * @example formatDateTime('2024-02-05T14:30:00', 'fr') // '5 février 2024 14:30'
 */
export function formatDateTime(
  date: string | Date,
  locale: SupportedLocale = 'fr'
): string {
  const d = typeof date === 'string' ? parseISO(date) : date;
  return format(d, 'd MMMM yyyy HH:mm', { locale: locales[locale] });
}

/**
 * Format time only
 * @example formatTime('2024-02-05T14:30:00') // '14:30'
 * @example formatTime('14:30') // '14:30' (already formatted)
 */
export function formatTime(date: string | Date): string {
  // If it's already a time string (HH:mm format), return as-is
  if (typeof date === 'string' && /^\d{1,2}:\d{2}$/.test(date)) {
    return date;
  }
  const d = typeof date === 'string' ? parseISO(date) : date;
  return format(d, 'HH:mm');
}

/**
 * Format relative time (e.g., "il y a 2h", "hier", "à l'instant")
 */
export function formatRelativeTime(
  date: string | Date,
  locale: SupportedLocale = 'fr'
): string {
  const d = typeof date === 'string' ? parseISO(date) : date;

  if (isToday(d)) {
    const distance = formatDistanceToNow(d, {
      addSuffix: true,
      locale: locales[locale],
    });
    return distance;
  }

  if (isYesterday(d)) {
    return locale === 'fr' ? 'Hier' : 'Yesterday';
  }

  return formatDate(d, locale);
}

/**
 * Format phone number for display
 * @example formatPhoneNumber('+24206123456') // '+242 06 12 34 56'
 */
export function formatPhoneNumber(phone: string): string {
  // Remove all non-digit characters except +
  const cleaned = phone.replace(/[^\d+]/g, '');

  // Congo format: +242 XX XXX XXXX
  if (cleaned.startsWith('+242') && cleaned.length >= 12) {
    const parts = [
      cleaned.slice(0, 4), // +242
      cleaned.slice(4, 6), // 06
      cleaned.slice(6, 9), // 123
      cleaned.slice(9, 13), // 4567
    ];
    return parts.filter(Boolean).join(' ');
  }

  // Generic: group by 2-3 digits
  if (cleaned.length > 6) {
    return cleaned.replace(/(\d{2,3})(?=\d)/g, '$1 ').trim();
  }

  return cleaned;
}

/**
 * Normalize phone number for storage (remove spaces and formatting)
 */
export function normalizePhoneNumber(phone: string): string {
  return phone.replace(/[\s\-().]/g, '');
}

/**
 * Format file size
 * @example formatFileSize(1024) // '1 KB'
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';

  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

/**
 * Format duration in milliseconds
 * @example formatDuration(5432) // '5.4s'
 */
export function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  return `${Math.floor(ms / 60000)}m ${Math.floor((ms % 60000) / 1000)}s`;
}

/**
 * Format count with label
 * @example formatCount(5, 'visiteur', 'visiteurs') // '5 visiteurs'
 */
export function formatCount(
  count: number,
  singular: string,
  plural: string
): string {
  return `${count} ${count <= 1 ? singular : plural}`;
}

/**
 * Format entry date for grouping (Today, Yesterday, or date)
 */
export function formatGroupDate(
  date: string,
  locale: SupportedLocale = 'fr'
): string {
  const d = parseISO(date);

  if (isToday(d)) {
    return locale === 'fr' ? "Aujourd'hui" : 'Today';
  }

  if (isYesterday(d)) {
    return locale === 'fr' ? 'Hier' : 'Yesterday';
  }

  return format(d, 'EEEE d MMMM', { locale: locales[locale] });
}
