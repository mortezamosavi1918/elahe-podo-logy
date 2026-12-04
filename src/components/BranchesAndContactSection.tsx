import {
  MapPin,
  Clock,
  Navigation,
  Map as MapIcon,
  Phone,
  MessageCircle,
  Instagram,
  Send,
  Share2,
  Copy,
  CalendarCheck,
} from 'lucide-react';
import type { Branch, ClinicSettings } from '../types/clinic';
import { formatDisplayPhone, normalizeTelHref, normalizeWhatsappLink, toPersianDigits } from '../utils/jalali';

interface BranchesAndContactSectionProps {
  branches: Branch[];
  settings: ClinicSettings;
  onSelectBranchForBooking: (branchId: string) => void;
  onCopyPhone: () => void;
  onShareSite: () => void;
  onUnconfiguredLink: (label: string) => void;
}

export function BranchesAndContactSection({
  branches,
  settings,
  onSelectBranchForBooking,
  onCopyPhone,
  onShareSite,
  onUnconfiguredLink,
}: BranchesAndContactSectionProps) {
  const whatsappHref = normalizeWhatsappLink(settings.whatsappNumber);
  const clinicTelHref = normalizeTelHref(settings.phoneNumber || settings.whatsappNumber);
  const clinicPhoneDisplay = formatDisplayPhone(settings.phoneNumber || settings.whatsappNumber);

  return (
    <section id="branches" className="py-16 lg:py-24 bg-[#FAF9F6] text-[#111114] border-b border-black/10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-10 border-b border-black/10">
          <div className="space-y-3 max-w-2xl">
            <p className="text-xs font-semibold text-[#9E7622]">موقعیت شعب و راه‌های ارتباطی</p>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[#111114] text-balance">
              شعب کلینیک آیت‌الله کاشانی و پاسداران
            </h2>
          </div>
          <p className="text-sm text-neutral-600 max-w-md leading-relaxed">
            آدرس دقیق، ساعات کاری و لینک مسیریابی هر شعبه مستقیماً از پنل مدیریت قابل ویرایش و به‌روزرسانی است.
          </p>
        </div>

        {/* Branches Grid */}
        <div className="mt-10 grid grid-cols-1 lg:grid-cols-2 gap-6">
          {branches.map((branch) => {
            const branchPhone = branch.phoneNumber || settings.phoneNumber || settings.whatsappNumber;
            const branchTelHref = normalizeTelHref(branchPhone);
            const branchPhoneDisplay = formatDisplayPhone(branchPhone);
            const fallbackQuery = encodeURIComponent(
              branch.exactAddress ? `${branch.exactAddress} تهران` : `${branch.name} تهران`
            );
            const resolvedMapUrl =
              branch.googleMapsUrl || `https://www.google.com/maps/search/?api=1&query=${fallbackQuery}`;
            const resolvedDirectionsUrl =
              branch.directionsUrl || `https://www.google.com/maps/dir/?api=1&destination=${fallbackQuery}`;

            return (
              <article
                key={branch.id}
                className="flex flex-col justify-between rounded-2xl border border-black/10 bg-white p-6 sm:p-7"
              >
                <div className="space-y-5">
                  <div className="flex items-start justify-between gap-4 border-b border-black/5 pb-4">
                    <div>
                      <p className="text-xs font-medium text-[#9E7622]">{branch.areaLabel}</p>
                      <h3 className="text-xl font-bold text-[#111114] mt-1">{branch.name}</h3>
                    </div>
                    <span className="text-xs font-medium text-neutral-500">
                      {branch.isActive ? 'فعال برای پذیرش' : 'غیرفعال موقت'}
                    </span>
                  </div>

                  <div className="space-y-3 text-sm">
                    <div className="flex items-start gap-3">
                      <MapPin className="h-5 w-5 text-[#9E7622] shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs text-neutral-500">نشانی دقیق شعبه</p>
                        {branch.exactAddress ? (
                          <p className="text-neutral-800 font-medium mt-0.5 leading-relaxed">
                            {branch.exactAddress}
                          </p>
                        ) : (
                          <p className="text-neutral-500 mt-0.5">
                            نشانی دقیق در پنل مدیریت ثبت می‌شود — برای دریافت لوکیشن مستقیم از واتساپ پیام دهید.
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Clock className="h-5 w-5 text-[#9E7622] shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs text-neutral-500">ساعات کاری</p>
                        {branch.workingHours ? (
                          <p className="text-neutral-800 font-medium mt-0.5">{branch.workingHours}</p>
                        ) : (
                          <p className="text-neutral-500 mt-0.5">
                            با تعیین وقت قبلی (قابل تنظیم در پنل مدیریت)
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Phone className="h-5 w-5 text-[#9E7622] shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs text-neutral-500">شماره هماهنگی شعبه</p>
                        {branchTelHref ? (
                          <a
                            href={branchTelHref}
                            dir="ltr"
                            className="inline-block text-neutral-900 font-semibold hover:text-[#9E7622] mt-0.5 tabular-nums"
                          >
                            {toPersianDigits(branchPhoneDisplay)}
                          </a>
                        ) : (
                          <p className="text-neutral-500 mt-0.5">در پنل مدیریت تنظیم نشده است</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-5 border-t border-black/5 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onSelectBranchForBooking(branch.id)}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#C89B3C] px-4 py-2.5 text-xs sm:text-sm font-bold text-[#0B0B0D] hover:bg-[#D8AD50] transition-colors cursor-pointer min-h-[42px] whitespace-nowrap shrink-0"
                  >
                    <CalendarCheck className="h-4 w-4" />
                    <span>رزرو نوبت در این شعبه</span>
                  </button>

                  <a
                    href={resolvedDirectionsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0B0B0D] px-4 py-2.5 text-xs sm:text-sm font-medium text-white hover:bg-[#1E1E24] transition-colors min-h-[42px] whitespace-nowrap shrink-0"
                  >
                    <Navigation className="h-4 w-4 text-[#C89B3C]" />
                    <span>مسیریابی</span>
                  </a>

                  <a
                    href={resolvedMapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-black/15 px-4 py-2.5 text-xs sm:text-sm font-medium text-[#111114] hover:border-[#C89B3C] transition-colors min-h-[42px] whitespace-nowrap shrink-0"
                  >
                    <MapIcon className="h-4 w-4 text-[#9E7622]" />
                    <span>نقشه گوگل</span>
                  </a>
                </div>
              </article>
            );
          })}
        </div>

        {/* Luxury Black Direct Contact Command Bar (All 6 Functional Buttons) */}
        <div
          id="about"
          className="mt-10 rounded-2xl bg-[#0B0B0D] text-white border border-[#C89B3C]/25 p-6 sm:p-8"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-3">
              <p className="text-xs font-semibold text-[#E2C275]">ارتباط مستقیم با کلینیک</p>
              <h3 className="text-xl sm:text-2xl font-bold text-white">
                {settings.clinicName}
              </h3>
              <p className="text-sm text-neutral-300 leading-relaxed">
                برای دریافت مشاوره اولیه، ارسال تصویر مشکل پا یا هماهنگی سریع نوبت می‌توانید از هر یک از دکمه‌های زیر استفاده کنید.
              </p>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {/* 1. دکمه تماس */}
              {clinicTelHref ? (
                <a
                  href={clinicTelHref}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#C89B3C] px-4 py-3 text-sm font-bold text-[#0B0B0D] hover:bg-[#D8AD50] transition-colors min-h-[48px] whitespace-nowrap"
                >
                  <Phone className="h-4 w-4 shrink-0" />
                  <span>تماس تلفنی</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => onUnconfiguredLink('شماره تماس')}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#C89B3C] px-4 py-3 text-sm font-bold text-[#0B0B0D] min-h-[48px]"
                >
                  <Phone className="h-4 w-4 shrink-0" />
                  <span>تماس تلفنی</span>
                </button>
              )}

              {/* 2. دکمه واتساپ */}
              {whatsappHref ? (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 rounded-xl border border-[#C89B3C]/50 bg-[#16161B] px-4 py-3 text-sm font-semibold text-[#E2C275] hover:bg-[#C89B3C]/15 transition-colors min-h-[48px] whitespace-nowrap"
                >
                  <MessageCircle className="h-4 w-4 shrink-0" />
                  <span>چت واتساپ</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => onUnconfiguredLink('واتساپ')}
                  className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#16161B] px-4 py-3 text-sm font-medium text-neutral-300 min-h-[48px]"
                >
                  <MessageCircle className="h-4 w-4 text-[#C89B3C]" />
                  <span>چت واتساپ</span>
                </button>
              )}

              {/* 3. دکمه اینستاگرام */}
              {settings.instagramUrl ? (
                <a
                  href={settings.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#16161B] px-4 py-3 text-sm font-medium text-white hover:border-[#C89B3C]/50 transition-colors min-h-[48px] whitespace-nowrap"
                >
                  <Instagram className="h-4 w-4 text-[#C89B3C] shrink-0" />
                  <span>صفحه اینستاگرام</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => onUnconfiguredLink('پروفایل اینستاگرام')}
                  className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#16161B] px-4 py-3 text-sm font-medium text-neutral-300 hover:border-[#C89B3C]/40 min-h-[48px] cursor-pointer whitespace-nowrap"
                >
                  <Instagram className="h-4 w-4 text-[#C89B3C] shrink-0" />
                  <span>صفحه اینستاگرام</span>
                </button>
              )}

              {/* 4. دکمه پیام در اینستاگرام */}
              {settings.instagramDmUrl ? (
                <a
                  href={settings.instagramDmUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#16161B] px-4 py-3 text-sm font-medium text-white hover:border-[#C89B3C]/50 transition-colors min-h-[48px] whitespace-nowrap"
                >
                  <Send className="h-4 w-4 text-[#C89B3C] shrink-0" />
                  <span>پیام در اینستاگرام</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => onUnconfiguredLink('لینک دایرکت اینستاگرام')}
                  className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#16161B] px-4 py-3 text-sm font-medium text-neutral-300 hover:border-[#C89B3C]/40 min-h-[48px] cursor-pointer whitespace-nowrap"
                >
                  <Send className="h-4 w-4 text-[#C89B3C] shrink-0" />
                  <span>پیام در اینستاگرام</span>
                </button>
              )}

              {/* 5. دکمه کپی شماره */}
              <button
                type="button"
                onClick={onCopyPhone}
                className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#16161B] px-4 py-3 text-sm font-medium text-white hover:border-[#C89B3C]/50 transition-colors cursor-pointer min-h-[48px] whitespace-nowrap"
              >
                <Copy className="h-4 w-4 text-[#C89B3C] shrink-0" />
                <span className="truncate">
                  {clinicPhoneDisplay ? `کپی ${toPersianDigits(clinicPhoneDisplay)}` : 'کپی شماره'}
                </span>
              </button>

              {/* 6. دکمه اشتراک‌گذاری */}
              <button
                type="button"
                onClick={onShareSite}
                className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#16161B] px-4 py-3 text-sm font-medium text-white hover:border-[#C89B3C]/50 transition-colors cursor-pointer min-h-[48px] whitespace-nowrap"
              >
                <Share2 className="h-4 w-4 text-[#C89B3C] shrink-0" />
                <span>اشتراک‌گذاری سایت</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
