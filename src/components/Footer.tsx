import type { ClinicSettings } from '../types/clinic';
import { formatDisplayPhone, normalizeTelHref, normalizeWhatsappLink, toPersianDigits } from '../utils/jalali';

interface FooterProps {
  settings: ClinicSettings;
  onNavigateAdmin: () => void;
  onBookClick: () => void;
}

export function Footer({ settings, onNavigateAdmin, onBookClick }: FooterProps) {
  const whatsappHref = normalizeWhatsappLink(settings.whatsappNumber);
  const telHref = normalizeTelHref(settings.phoneNumber || settings.whatsappNumber);
  const phoneDisplay = formatDisplayPhone(settings.phoneNumber || settings.whatsappNumber);

  return (
    <footer className="bg-[#070709] text-neutral-400 border-t border-[#C89B3C]/20 py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-center gap-3.5">
          <img
            src="/assets/aistudio/5800942951113364058_1__9f40cc4c.jpg"
            alt="لوگو کلینیک پودولوژی الهه سعادت‌مندی"
            className="h-12 w-12 rounded-lg object-cover border border-[#C89B3C]/30 bg-black"
            referrerPolicy="no-referrer"
          />
          <div>
            <p className="text-sm font-bold text-white">{settings.clinicName}</p>
            <p className="text-xs text-neutral-500 mt-0.5">
              شعب آیت‌الله کاشانی و پاسداران · تمامی حقوق محفوظ است
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs sm:text-sm">
          <button
            type="button"
            onClick={onBookClick}
            className="text-[#E2C275] hover:underline cursor-pointer"
          >
            رزرو نوبت آنلاین
          </button>
          {whatsappHref && (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors"
            >
              واتساپ کلینیک
            </a>
          )}
          {telHref && (
            <a href={telHref} dir="ltr" className="hover:text-white transition-colors tabular-nums">
              {toPersianDigits(phoneDisplay)}
            </a>
          )}
          <button
            type="button"
            onClick={onNavigateAdmin}
            className="hover:text-white transition-colors cursor-pointer"
          >
            پنل مدیریت
          </button>
        </div>
      </div>
    </footer>
  );
}
