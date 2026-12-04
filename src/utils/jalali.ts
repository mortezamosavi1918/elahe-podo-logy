const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function toEnglishDigits(value: string): string {
  let result = value;
  for (let i = 0; i < 10; i++) {
    result = result.replaceAll(PERSIAN_DIGITS[i], String(i));
    result = result.replaceAll(ARABIC_DIGITS[i], String(i));
  }
  return result;
}

export function toPersianDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)]);
}

export function formatJalaliDate(isoDate: string): string {
  if (!isoDate) return '';
  try {
    const parts = isoDate.split('-').map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
    const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2], 12, 0, 0));
    return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: 'Asia/Tehran',
    }).format(date);
  } catch {
    return isoDate;
  }
}

export function formatJalaliShort(isoDate: string): string {
  if (!isoDate) return '';
  try {
    const parts = isoDate.split('-').map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
    const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2], 12, 0, 0));
    return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      month: 'short',
      day: 'numeric',
      weekday: 'short',
      timeZone: 'Asia/Tehran',
    }).format(date);
  } catch {
    return isoDate;
  }
}

export function getUpcomingBookingDays(count = 14): { iso: string; label: string; weekday: string; isFriday: boolean }[] {
  const days: { iso: string; label: string; weekday: string; isFriday: boolean }[] = [];
  const now = new Date();
  for (let i = 0; i < count; i++) {
    const d = new Date(now.getTime() + i * 86400000);
    const iso = d.toISOString().slice(0, 10);
    const weekday = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      weekday: 'short',
      timeZone: 'Asia/Tehran',
    }).format(d);
    const label = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      month: 'short',
      day: 'numeric',
      timeZone: 'Asia/Tehran',
    }).format(d);
    const enWeekday = new Intl.DateTimeFormat('en-US', {
      weekday: 'short',
      timeZone: 'Asia/Tehran',
    }).format(d);
    days.push({
      iso,
      label,
      weekday: i === 0 ? 'امروز' : i === 1 ? 'فردا' : weekday,
      isFriday: enWeekday === 'Fri',
    });
  }
  return days;
}

export function normalizeWhatsappLink(rawNumber: string): string {
  const digits = toEnglishDigits(rawNumber || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('09') && digits.length === 11) {
    return `https://wa.me/98${digits.slice(1)}`;
  }
  if (digits.startsWith('98')) {
    return `https://wa.me/${digits}`;
  }
  return `https://wa.me/${digits}`;
}

export function normalizeTelHref(rawNumber: string): string {
  const digits = toEnglishDigits(rawNumber || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('98') && digits.length >= 12) {
    return `tel:+${digits}`;
  }
  if (digits.startsWith('0')) {
    return `tel:+98${digits.slice(1)}`;
  }
  return `tel:${digits}`;
}

export function formatDisplayPhone(rawNumber: string): string {
  const digits = toEnglishDigits(rawNumber || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('98') && digits.length === 12) {
    return `0${digits.slice(2)}`;
  }
  return digits;
}

export function isValidIranMobile(phone: string): boolean {
  const normalized = toEnglishDigits(phone).replace(/[\s\-()]/g, '');
  return /^09\d{9}$/.test(normalized);
}

export function normalizeIranMobile(phone: string): string {
  const normalized = toEnglishDigits(phone).replace(/[\s\-()]/g, '');
  if (/^\+989\d{9}$/.test(normalized)) {
    return `0${normalized.slice(3)}`;
  }
  if (/^989\d{9}$/.test(normalized)) {
    return `0${normalized.slice(2)}`;
  }
  return normalized;
}
