import { useState, useEffect, useCallback } from 'react';
import { CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { ServicesSection } from './components/ServicesSection';
import { GallerySection } from './components/GallerySection';
import { BranchesAndContactSection } from './components/BranchesAndContactSection';
import { BookingSection } from './components/BookingSection';
import { Footer } from './components/Footer';
import { FloatingWhatsApp } from './components/FloatingWhatsApp';
import { AdminPanel } from './components/AdminPanel';
import type { PublicClinicPayload } from './types/clinic';
import { formatDisplayPhone } from './utils/jalali';

interface ToastState {
  message: string;
  type: 'success' | 'error';
}

export default function App() {
  const [clinicData, setClinicData] = useState<PublicClinicPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [isAdminView, setIsAdminView] = useState(() => window.location.pathname === '/admin');

  const [preselectedBranchId, setPreselectedBranchId] = useState('');
  const [preselectedServiceId, setPreselectedServiceId] = useState('');
  const [toast, setToast] = useState<ToastState | null>(null);

  const notify = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const fetchClinicData = useCallback(async () => {
    try {
      const res = await fetch('/api/clinic');
      if (!res.ok) throw new Error('Failed to load clinic data');
      const data = (await res.json()) as PublicClinicPayload;
      setClinicData(data);
      setLoadError('');
    } catch {
      setLoadError('خطا در بارگذاری اطلاعات کلینیک. لطفاً صفحه را مجدداً بارگذاری کنید.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchClinicData();
  }, [fetchClinicData]);

  useEffect(() => {
    const onPopState = () => {
      setIsAdminView(window.location.pathname === '/admin');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateAdmin = () => {
    window.history.pushState({}, '', '/admin');
    setIsAdminView(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateHome = () => {
    if (window.location.pathname === '/admin') {
      window.history.pushState({}, '', '/');
    }
    setIsAdminView(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollToBooking = (opts?: { branchId?: string; serviceId?: string }) => {
    if (opts?.branchId) setPreselectedBranchId(opts.branchId);
    if (opts?.serviceId) setPreselectedServiceId(opts.serviceId);

    if (isAdminView) {
      navigateHome();
      setTimeout(() => {
        document.getElementById('booking')?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } else {
      document.getElementById('booking')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleCopyPhone = async () => {
    const raw = clinicData?.settings.phoneNumber || clinicData?.settings.whatsappNumber || '';
    const display = formatDisplayPhone(raw);
    if (!display) {
      notify('شماره تماس هنوز در پنل مدیریت ثبت نشده است.', 'error');
      return;
    }
    try {
      await navigator.clipboard.writeText(display);
      notify(`شماره ${display} در حافظه کپی شد.`);
    } catch {
      notify(`شماره تماس کلینیک: ${display}`);
    }
  };

  const handleShareSite = async () => {
    const shareUrl = window.location.origin;
    const shareTitle = clinicData?.settings.clinicName || 'کلینیک تخصصی پودولوژی الهه سعادت‌مندی';
    try {
      if (navigator.share) {
        await navigator.share({
          title: shareTitle,
          text: 'کلینیک تخصصی پودولوژی الهه سعادت‌مندی — رزرو آنلاین نوبت',
          url: shareUrl,
        });
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      notify('لینک وب‌سایت کلینیک کپی شد و آماده اشتراک‌گذاری است.');
    } catch {
      try {
        await navigator.clipboard.writeText(shareUrl);
        notify('لینک وب‌سایت کلینیک کپی شد.');
      } catch {
        notify('امکان اشتراک‌گذاری خودکار در این مرورگر فعال نیست.', 'error');
      }
    }
  };

  const handleUnconfiguredLink = (label: string) => {
    notify(`${label} هنوز در پنل مدیریت تنظیم نشده است. می‌توانید از بخش پنل مدیریت آن را ثبت کنید.`, 'error');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B0B0D] text-white flex flex-col items-center justify-center gap-4">
        <Loader2 className="h-8 w-8 animate-spin text-[#C89B3C]" />
        <p className="text-sm text-neutral-300">در حال آماده‌سازی کلینیک تخصصی پودولوژی...</p>
      </div>
    );
  }

  if (loadError || !clinicData) {
    return (
      <div className="min-h-screen bg-[#0B0B0D] text-white flex flex-col items-center justify-center gap-4 px-4 text-center">
        <AlertCircle className="h-10 w-10 text-red-400" />
        <p className="text-sm text-neutral-200">{loadError || 'خطا در دریافت اطلاعات'}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="rounded-lg bg-[#C89B3C] px-5 py-2.5 text-sm font-bold text-[#0B0B0D] cursor-pointer"
        >
          تلاش مجدد
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6]">
      <Navbar
        settings={clinicData.settings}
        isAdminView={isAdminView}
        onNavigateAdmin={navigateAdmin}
        onNavigateHome={navigateHome}
        onBookClick={() => scrollToBooking()}
        onCopyPhone={handleCopyPhone}
        onShareSite={handleShareSite}
        onUnconfiguredLink={handleUnconfiguredLink}
      />

      <main className="flex-1">
        {isAdminView ? (
          <AdminPanel
            onBackToSite={navigateHome}
            onDataMutated={fetchClinicData}
            onNotify={notify}
          />
        ) : (
          <>
            <HeroSection
              settings={clinicData.settings}
              onBookClick={() => scrollToBooking()}
              onCopyPhone={handleCopyPhone}
              onShareSite={handleShareSite}
              onUnconfiguredLink={handleUnconfiguredLink}
            />
            <ServicesSection
              services={clinicData.services}
              onSelectServiceForBooking={(serviceId) => scrollToBooking({ serviceId })}
            />
            <GallerySection items={clinicData.gallery} />
            <BranchesAndContactSection
              branches={clinicData.branches}
              settings={clinicData.settings}
              onSelectBranchForBooking={(branchId) => scrollToBooking({ branchId })}
              onCopyPhone={handleCopyPhone}
              onShareSite={handleShareSite}
              onUnconfiguredLink={handleUnconfiguredLink}
            />
            <BookingSection
              branches={clinicData.branches}
              services={clinicData.services}
              settings={clinicData.settings}
              preselectedBranchId={preselectedBranchId}
              preselectedServiceId={preselectedServiceId}
            />
          </>
        )}
      </main>

      <Footer
        settings={clinicData.settings}
        onNavigateAdmin={navigateAdmin}
        onBookClick={() => scrollToBooking()}
      />

      <FloatingWhatsApp
        whatsappNumber={clinicData.settings.whatsappNumber}
        onUnconfigured={() => handleUnconfiguredLink('شماره واتساپ')}
      />

      {/* Non-blocking Toast Banner */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-20 right-4 sm:right-6 z-50 flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs sm:text-sm font-medium shadow-2xl max-w-sm ${
            toast.type === 'error'
              ? 'border-red-500/40 bg-[#1B1214] text-red-200'
              : 'border-[#C89B3C]/50 bg-[#121216] text-white'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="h-4 w-4 text-red-400 shrink-0" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-[#C89B3C] shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
