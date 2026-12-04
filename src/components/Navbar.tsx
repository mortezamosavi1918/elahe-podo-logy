import { useState, useEffect } from 'react';
import { Menu, X, Phone, MessageCircle, Instagram, Send, Share2, Copy, ShieldCheck, CalendarCheck } from 'lucide-react';
import type { ClinicSettings } from '../types/clinic';
import { formatDisplayPhone, normalizeTelHref, normalizeWhatsappLink } from '../utils/jalali';

interface NavbarProps {
  settings: ClinicSettings;
  isAdminView: boolean;
  onNavigateAdmin: () => void;
  onNavigateHome: () => void;
  onBookClick: () => void;
  onCopyPhone: () => void;
  onShareSite: () => void;
  onUnconfiguredLink: (label: string) => void;
}

export function Navbar({
  settings,
  isAdminView,
  onNavigateAdmin,
  onNavigateHome,
  onBookClick,
  onCopyPhone,
  onShareSite,
  onUnconfiguredLink,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const whatsappHref = normalizeWhatsappLink(settings.whatsappNumber);
  const telHref = normalizeTelHref(settings.phoneNumber || settings.whatsappNumber);
  const displayPhone = formatDisplayPhone(settings.phoneNumber || settings.whatsappNumber);

  const handleAnchorNav = (id: string) => {
    setMobileOpen(false);
    if (isAdminView) {
      onNavigateHome();
      setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }, 80);
    } else {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#C89B3C]/20 bg-[#0B0B0D]/95 backdrop-blur-md text-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onNavigateHome();
            }}
            className="flex items-center gap-3 text-right whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C89B3C] rounded-md px-1 py-1"
          >
            <img
              src="/assets/aistudio/5800942951113364058_1__9f40cc4c.jpg"
              alt="نشان رسمی کلینیک پودولوژی الهه سعادت‌مندی"
              className="h-9 w-9 rounded-md object-cover border border-[#C89B3C]/30 bg-black shrink-0"
              referrerPolicy="no-referrer"
            />
            <span className="text-base sm:text-lg font-semibold tracking-tight text-white">
              {settings.specialistName}
            </span>
          </button>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-neutral-300">
            <button
              type="button"
              onClick={() => handleAnchorNav('services')}
              className="hover:text-[#E2C275] transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1"
            >
              خدمات تخصصی
            </button>
            <button
              type="button"
              onClick={() => handleAnchorNav('gallery')}
              className="hover:text-[#E2C275] transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1"
            >
              گالری نمونه‌کارها
            </button>
            <button
              type="button"
              onClick={() => handleAnchorNav('branches')}
              className="hover:text-[#E2C275] transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1"
            >
              شعب و تماس
            </button>
            <button
              type="button"
              onClick={() => handleAnchorNav('about')}
              className="hover:text-[#E2C275] transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1"
            >
              درباره کلینیک
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onNavigateAdmin();
              }}
              className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 ${
                isAdminView ? 'text-[#E2C275] underline underline-offset-8' : 'hover:text-[#E2C275]'
              }`}
            >
              پنل مدیریت
            </button>
          </nav>

          {/* Zone 3: 1 Primary CTA + Mobile Menu Button */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onBookClick();
              }}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#C89B3C] px-4 py-2 text-xs sm:text-sm font-semibold text-[#0B0B0D] transition-colors hover:bg-[#D8AD50] whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
            >
              <CalendarCheck className="h-4 w-4 shrink-0" />
              <span>رزرو نوبت</span>
            </button>

            <button
              type="button"
              aria-label={mobileOpen ? 'بستن منو' : 'باز کردن منو'}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex lg:hidden items-center justify-center rounded-lg border border-white/15 p-2 text-neutral-200 hover:border-[#C89B3C]/50 hover:text-white min-h-[44px] min-w-[44px]"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-full max-w-sm flex-col bg-[#0E0E11] text-white border-l border-[#C89B3C]/20 shadow-2xl overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div className="flex items-center gap-3">
                <img
                  src="/assets/aistudio/5800942951113364058_1__9f40cc4c.jpg"
                  alt="لوگو کلینیک"
                  className="h-10 w-10 rounded-md object-cover border border-[#C89B3C]/30 bg-black"
                />
                <div className="text-right">
                  <p className="text-sm font-bold text-white">{settings.specialistName}</p>
                  <p className="text-xs text-[#D4AF37]">پودولوژیست تخصصی</p>
                </div>
              </div>
              <button
                type="button"
                aria-label="بستن منو"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg border border-white/15 p-2 text-neutral-300 hover:text-white min-h-[44px] min-w-[44px] flex items-center justify-center"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-col gap-1 p-4">
              <button
                type="button"
                onClick={() => handleAnchorNav('services')}
                className="flex items-center justify-between rounded-lg px-4 py-3 text-sm font-medium text-neutral-200 hover:bg-white/5 hover:text-[#E2C275] text-right min-h-[44px]"
              >
                <span>خدمات تخصصی پودولوژی</span>
              </button>
              <button
                type="button"
                onClick={() => handleAnchorNav('gallery')}
                className="flex items-center justify-between rounded-lg px-4 py-3 text-sm font-medium text-neutral-200 hover:bg-white/5 hover:text-[#E2C275] text-right min-h-[44px]"
              >
                <span>گالری تصاویر قبل و بعد</span>
              </button>
              <button
                type="button"
                onClick={() => handleAnchorNav('branches')}
                className="flex items-center justify-between rounded-lg px-4 py-3 text-sm font-medium text-neutral-200 hover:bg-white/5 hover:text-[#E2C275] text-right min-h-[44px]"
              >
                <span>شعب آیت‌الله کاشانی و پاسداران</span>
              </button>
              <button
                type="button"
                onClick={() => handleAnchorNav('about')}
                className="flex items-center justify-between rounded-lg px-4 py-3 text-sm font-medium text-neutral-200 hover:bg-white/5 hover:text-[#E2C275] text-right min-h-[44px]"
              >
                <span>درباره کلینیک</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onNavigateAdmin();
                }}
                className="flex items-center gap-2 rounded-lg px-4 py-3 text-sm font-medium text-[#E2C275] hover:bg-white/5 text-right min-h-[44px]"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>ورود به پنل مدیریت</span>
              </button>
            </div>

            <div className="mt-auto border-t border-white/10 p-5 space-y-3">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onBookClick();
                }}
                className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#C89B3C] px-4 py-3 text-sm font-semibold text-[#0B0B0D] hover:bg-[#D8AD50] min-h-[46px]"
              >
                <CalendarCheck className="h-4 w-4" />
                <span>رزرو آنلاین نوبت</span>
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                {telHref ? (
                  <a
                    href={telHref}
                    className="flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-medium text-white hover:border-[#C89B3C]/50 min-h-[44px]"
                  >
                    <Phone className="h-4 w-4 text-[#C89B3C]" />
                    <span>تماس تلفنی</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => onUnconfiguredLink('شماره تماس')}
                    className="flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-medium text-white min-h-[44px]"
                  >
                    <Phone className="h-4 w-4 text-[#C89B3C]" />
                    <span>تماس تلفنی</span>
                  </button>
                )}

                {whatsappHref ? (
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 rounded-lg border border-[#C89B3C]/40 bg-[#C89B3C]/10 px-3 py-2.5 text-xs font-medium text-[#E2C275] hover:bg-[#C89B3C]/20 min-h-[44px]"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>واتساپ کلینیک</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => onUnconfiguredLink('واتساپ')}
                    className="flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-medium text-white min-h-[44px]"
                  >
                    <MessageCircle className="h-4 w-4 text-[#C89B3C]" />
                    <span>واتساپ</span>
                  </button>
                )}

                {settings.instagramUrl ? (
                  <a
                    href={settings.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-medium text-white hover:border-[#C89B3C]/50 min-h-[44px]"
                  >
                    <Instagram className="h-4 w-4 text-[#C89B3C]" />
                    <span>اینستاگرام</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => onUnconfiguredLink('لینک اینستاگرام')}
                    className="flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-medium text-neutral-300 min-h-[44px]"
                  >
                    <Instagram className="h-4 w-4 text-[#C89B3C]" />
                    <span>اینستاگرام</span>
                  </button>
                )}

                {settings.instagramDmUrl ? (
                  <a
                    href={settings.instagramDmUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-medium text-white hover:border-[#C89B3C]/50 min-h-[44px]"
                  >
                    <Send className="h-4 w-4 text-[#C89B3C]" />
                    <span>دایرکت اینستاگرام</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => onUnconfiguredLink('دایرکت اینستاگرام')}
                    className="flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-medium text-neutral-300 min-h-[44px]"
                  >
                    <Send className="h-4 w-4 text-[#C89B3C]" />
                    <span>دایرکت اینستاگرام</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onCopyPhone}
                  className="flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-medium text-white hover:border-[#C89B3C]/50 min-h-[44px]"
                >
                  <Copy className="h-4 w-4 text-[#C89B3C]" />
                  <span className="truncate">{displayPhone ? `کپی ${displayPhone}` : 'کپی شماره'}</span>
                </button>

                <button
                  type="button"
                  onClick={onShareSite}
                  className="flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-medium text-white hover:border-[#C89B3C]/50 min-h-[44px]"
                >
                  <Share2 className="h-4 w-4 text-[#C89B3C]" />
                  <span>اشتراک‌گذاری</span>
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
