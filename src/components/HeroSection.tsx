import { CalendarCheck, MessageCircle, Phone, MapPin, Shield, Copy, Share2 } from 'lucide-react';
import type { ClinicSettings } from '../types/clinic';
import { formatDisplayPhone, normalizeTelHref, normalizeWhatsappLink, toPersianDigits } from '../utils/jalali';

interface HeroSectionProps {
  settings: ClinicSettings;
  onBookClick: () => void;
  onCopyPhone: () => void;
  onShareSite: () => void;
  onUnconfiguredLink: (label: string) => void;
}

export function HeroSection({
  settings,
  onBookClick,
  onCopyPhone,
  onShareSite,
  onUnconfiguredLink,
}: HeroSectionProps) {
  const whatsappHref = normalizeWhatsappLink(settings.whatsappNumber);
  const telHref = normalizeTelHref(settings.phoneNumber || settings.whatsappNumber);
  const displayPhone = formatDisplayPhone(settings.phoneNumber || settings.whatsappNumber);

  return (
    <section className="bg-[#0B0B0D] text-white border-b border-[#C89B3C]/20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Right Column in RTL: Official Brand Mark & Editorial Headline */}
          <div className="lg:col-span-6 flex flex-col justify-between gap-8">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-4 rounded-xl bg-black border border-[#C89B3C]/25 p-3">
                <img
                  src="/assets/aistudio/5800942951113364058_1__9f40cc4c.jpg"
                  alt="لوگوی رسمی الهه سعادت‌مندی - پودولوژیست"
                  className="h-20 w-20 sm:h-24 sm:w-24 rounded-lg object-cover bg-black shrink-0"
                  referrerPolicy="no-referrer"
                />
                <div className="pl-2">
                  <p className="font-latin-serif text-lg sm:text-xl tracking-wider text-[#E2C275] uppercase">
                    Elahe Saadatmandi
                  </p>
                  <p className="text-xs sm:text-sm text-neutral-300 mt-1">
                    {settings.specialistTitle}
                  </p>
                  <p className="text-xs text-neutral-400 mt-1">
                    شعب آیت‌الله کاشانی · پاسداران
                  </p>
                </div>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[2.85rem] font-bold leading-[1.35] text-white text-balance">
                درمان تخصصی پا و ناخن با استانداردهای استریل کلینیکی
              </h1>

              <p className="text-base leading-relaxed text-neutral-300 max-w-xl">
                {settings.aboutText}
              </p>
            </div>

            {/* Primary CTA & Direct WhatsApp */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onBookClick}
                  className="inline-flex items-center justify-center gap-2.5 rounded-lg bg-[#C89B3C] px-6 py-3.5 text-sm sm:text-base font-bold text-[#0B0B0D] transition-colors hover:bg-[#D8AD50] cursor-pointer min-h-[48px] whitespace-nowrap shrink-0"
                >
                  <CalendarCheck className="h-5 w-5 shrink-0" />
                  <span>رزرو نوبت آنلاین</span>
                </button>

                {whatsappHref ? (
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2.5 rounded-lg border border-[#C89B3C]/50 bg-[#141418] px-5 py-3.5 text-sm sm:text-base font-medium text-[#E2C275] transition-colors hover:bg-[#C89B3C]/15 min-h-[48px] whitespace-nowrap shrink-0"
                  >
                    <MessageCircle className="h-5 w-5 shrink-0" />
                    <span>مشاوره مستقیم در واتساپ</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => onUnconfiguredLink('واتساپ')}
                    className="inline-flex items-center justify-center gap-2.5 rounded-lg border border-white/20 bg-[#141418] px-5 py-3.5 text-sm font-medium text-neutral-200 min-h-[48px]"
                  >
                    <MessageCircle className="h-5 w-5 text-[#C89B3C]" />
                    <span>مشاوره در واتساپ</span>
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs sm:text-sm text-neutral-400">
                {telHref ? (
                  <a
                    href={telHref}
                    className="inline-flex items-center gap-1.5 hover:text-[#E2C275] transition-colors"
                  >
                    <Phone className="h-4 w-4 text-[#C89B3C]" />
                    <span className="tabular-nums" dir="ltr">
                      {displayPhone ? toPersianDigits(displayPhone) : 'تماس با کلینیک'}
                    </span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => onUnconfiguredLink('شماره تماس')}
                    className="inline-flex items-center gap-1.5 hover:text-[#E2C275]"
                  >
                    <Phone className="h-4 w-4 text-[#C89B3C]" />
                    <span>تماس با کلینیک</span>
                  </button>
                )}

                <span aria-hidden="true" className="text-neutral-600">·</span>

                <button
                  type="button"
                  onClick={onCopyPhone}
                  className="inline-flex items-center gap-1.5 hover:text-[#E2C275] transition-colors cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5 text-[#C89B3C]" />
                  <span>کپی شماره تماس</span>
                </button>

                <span aria-hidden="true" className="text-neutral-600">·</span>

                <button
                  type="button"
                  onClick={onShareSite}
                  className="inline-flex items-center gap-1.5 hover:text-[#E2C275] transition-colors cursor-pointer"
                >
                  <Share2 className="h-3.5 w-3.5 text-[#C89B3C]" />
                  <span>اشتراک‌گذاری</span>
                </button>
              </div>
            </div>
          </div>

          {/* Left Column in RTL: Architectural Clinical Suite Photography */}
          <div className="lg:col-span-6 flex">
            <div className="relative w-full min-h-[280px] lg:min-h-[440px] overflow-hidden rounded-2xl border border-[#C89B3C]/25 bg-[#141418]">
              <img
                src="/src/assets/images/hero_podology_clinic_1796405332502.jpg"
                alt="فضای درمانی استریل کلینیک تخصصی پودولوژی الهه سعادت‌مندی"
                className="h-full w-full object-cover"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
              <div className="absolute bottom-0 inset-x-0 p-5 sm:p-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-xs text-[#E2C275] font-medium">محیط درمانی اختصاصی</p>
                  <p className="text-base sm:text-lg font-semibold text-white mt-0.5">
                    کلینیک تخصصی پودولوژی الهه سعادت‌مندی
                  </p>
                </div>
                <span className="text-xs text-neutral-300">تهران · آیت‌الله کاشانی و پاسداران</span>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Trust & Facility Strip Below Hero Split */}
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-[#C89B3C]/20 rounded-xl overflow-hidden border border-[#C89B3C]/20">
          <div className="bg-[#121216] p-5 flex items-start gap-3">
            <MapPin className="h-5 w-5 text-[#C89B3C] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-white">دو شعبه فعال در تهران</p>
              <p className="text-xs text-neutral-400 mt-1">کلینیک آیت‌الله کاشانی و کلینیک پاسداران</p>
            </div>
          </div>
          <div className="bg-[#121216] p-5 flex items-start gap-3">
            <Shield className="h-5 w-5 text-[#C89B3C] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-white">استریلیزاسیون کامل</p>
              <p className="text-xs text-neutral-400 mt-1">ابزارهای پک‌شده اتوکلاو با استاندارد بالینی</p>
            </div>
          </div>
          <div className="bg-[#121216] p-5 flex items-start gap-3">
            <CalendarCheck className="h-5 w-5 text-[#C89B3C] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-white">رزرو آنلاین بدون تداخل</p>
              <p className="text-xs text-neutral-400 mt-1">انتخاب شعبه، تاریخ شمسی و ساعت آزاد</p>
            </div>
          </div>
          <div className="bg-[#121216] p-5 flex items-start gap-3">
            <MessageCircle className="h-5 w-5 text-[#C89B3C] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-white">پاسخگویی مستقیم کلینیک</p>
              <p className="text-xs text-neutral-400 mt-1">ارتباط سریع از طریق واتساپ و تماس تلفنی</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
