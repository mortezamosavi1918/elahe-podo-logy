import { useState, useEffect, useCallback, type FormEvent, type ChangeEvent } from 'react';
import {
  ShieldCheck,
  LogOut,
  Calendar,
  Settings,
  MapPin,
  BriefcaseMedical,
  Images,
  Check,
  X,
  Trash2,
  Phone,
  MessageCircle,
  Upload,
  Plus,
  Loader2,
  ArrowRight,
  Lock,
} from 'lucide-react';
import {
  GALLERY_CATEGORIES,
  type AdminAuthStatus,
  type Appointment,
  type AppointmentStatus,
  type Branch,
  type ClinicSettings,
  type GalleryCategory,
  type GalleryItem,
  type ServiceItem,
} from '../types/clinic';
import {
  formatJalaliDate,
  normalizeTelHref,
  normalizeWhatsappLink,
  toPersianDigits,
} from '../utils/jalali';

interface AdminPanelProps {
  onBackToSite: () => void;
  onDataMutated: () => Promise<void>;
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

type AdminTab = 'appointments' | 'settings' | 'branches' | 'services' | 'gallery';

interface DashboardData {
  databaseMode: 'sqlite' | 'supabase';
  settings: ClinicSettings;
  branches: Branch[];
  services: ServiceItem[];
  gallery: GalleryItem[];
  appointments: Appointment[];
}

const STATUS_LABELS: Record<AppointmentStatus, { label: string; className: string }> = {
  pending: { label: 'در انتظار تأیید', className: 'text-amber-300 bg-amber-500/15 border-amber-500/30' },
  confirmed: { label: 'تأیید شده', className: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30' },
  completed: { label: 'انجام شده', className: 'text-sky-300 bg-sky-500/15 border-sky-500/30' },
  cancelled: { label: 'لغو شده', className: 'text-red-300 bg-red-500/15 border-red-500/30' },
};

export function AdminPanel({ onBackToSite, onDataMutated, onNotify }: AdminPanelProps) {
  const [authStatus, setAuthStatus] = useState<AdminAuthStatus | null>(null);
  const [token, setToken] = useState<string>('');
  const [adminEmail, setAdminEmail] = useState<string>('');
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  // Auth form fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submittingAuth, setSubmittingAuth] = useState(false);

  // Dashboard state
  const [activeTab, setActiveTab] = useState<AdminTab>('appointments');
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [loadingDashboard, setLoadingDashboard] = useState(false);

  // Appointment filters
  const [statusFilter, setStatusFilter] = useState<AppointmentStatus | 'all'>('all');
  const [branchFilter, setBranchFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Editable Settings state
  const [settingsForm, setSettingsForm] = useState<ClinicSettings | null>(null);
  const [slotsText, setSlotsText] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);

  // Editable Branches state
  const [branchesForm, setBranchesForm] = useState<Branch[]>([]);
  const [savingBranchId, setSavingBranchId] = useState<string | null>(null);

  // New/Edit Service state
  const [serviceForm, setServiceForm] = useState({
    id: '',
    title: '',
    category: 'درمان تخصصی ناخن',
    description: '',
    durationMinutes: 45,
    priceText: 'تعیین پس از ارزیابی حضوری',
    sortOrder: 10,
    isActive: true,
  });
  const [savingService, setSavingService] = useState(false);

  // New Gallery Upload state
  const [galleryMode, setGalleryMode] = useState<'before_after' | 'single'>('before_after');
  const [galleryForm, setGalleryForm] = useState({
    title: '',
    category: 'ingrown' as GalleryCategory,
    description: '',
    beforeImageUrl: '',
    afterImageUrl: '',
    singleImageUrl: '',
    consentConfirmed: false,
  });
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [savingGallery, setSavingGallery] = useState(false);

  const checkAuthStatus = useCallback(async () => {
    setAuthLoading(true);
    try {
      const res = await fetch('/api/admin/auth/status');
      if (res.ok) {
        const data = (await res.json()) as AdminAuthStatus;
        setAuthStatus(data);
        if (data.adminEmail) {
          setLoginEmail(data.adminEmail);
        }
      }
    } catch {
      setAuthError('خطا در برقراری ارتباط با سرور.');
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    void checkAuthStatus();
  }, [checkAuthStatus]);

  const fetchDashboard = useCallback(
    async (authToken: string) => {
      if (!authToken) return;
      setLoadingDashboard(true);
      try {
        const res = await fetch('/api/admin/dashboard', {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (res.status === 401) {
          setToken('');
          setDashboard(null);
          onNotify('نشست مدیر منقضی شد. لطفاً دوباره وارد شوید.', 'error');
          return;
        }
        if (!res.ok) {
          throw new Error('Dashboard fetch failed');
        }
        const data = (await res.json()) as DashboardData;
        setDashboard(data);
        setSettingsForm(data.settings);
        setSlotsText(data.settings.bookingSlots.join(', '));
        setBranchesForm(data.branches);
      } catch {
        onNotify('خطا در دریافت اطلاعات پنل مدیریت.', 'error');
      } finally {
        setLoadingDashboard(false);
      }
    },
    [onNotify]
  );

  const handleBootstrap = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (loginPassword.length < 8) {
      setAuthError('رمز عبور باید حداقل ۸ کاراکتر باشد.');
      return;
    }
    if (loginPassword !== confirmPassword) {
      setAuthError('رمز عبور و تکرار آن یکسان نیستند.');
      return;
    }
    setSubmittingAuth(true);
    try {
      const res = await fetch('/api/admin/bootstrap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail.trim(), password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'خطا در ایجاد حساب مدیر.');
        return;
      }
      setToken(data.token);
      setAdminEmail(data.email);
      setLoginPassword('');
      setConfirmPassword('');
      await checkAuthStatus();
      await fetchDashboard(data.token);
      onNotify('حساب مدیر با موفقیت راه‌اندازی و وارد شدید.');
    } catch {
      setAuthError('خطای شبکه هنگام ثبت مدیر.');
    } finally {
      setSubmittingAuth(false);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setSubmittingAuth(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail.trim(), password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'ایمیل یا رمز عبور نادرست است.');
        return;
      }
      setToken(data.token);
      setAdminEmail(data.email);
      setLoginPassword('');
      await fetchDashboard(data.token);
      onNotify('به پنل مدیریت کلینیک خوش آمدید.');
    } catch {
      setAuthError('خطا در اتصال به سرور.');
    } finally {
      setSubmittingAuth(false);
    }
  };

  const handleLogout = async () => {
    if (token) {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
    setToken('');
    setDashboard(null);
    onNotify('از پنل مدیریت خارج شدید.');
  };

  const handleAppointmentStatus = async (id: string, status: AppointmentStatus) => {
    try {
      const res = await fetch(`/api/admin/appointments/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error();
      await fetchDashboard(token);
      onNotify('وضعیت نوبت به‌روزرسانی شد.');
    } catch {
      onNotify('خطا در تغییر وضعیت نوبت.', 'error');
    }
  };

  const handleDeleteAppointment = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/appointments/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error();
      await fetchDashboard(token);
      onNotify('نوبت حذف شد.');
    } catch {
      onNotify('خطا در حذف نوبت.', 'error');
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!settingsForm) return;
    setSavingSettings(true);
    try {
      const parsedSlots = slotsText
        .split(/[,،\n]+/)
        .map((s) => s.trim())
        .filter((s) => /^\d{2}:\d{2}$/.test(s));

      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...settingsForm,
          bookingSlots: parsedSlots.length > 0 ? parsedSlots : settingsForm.bookingSlots,
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || 'خطا');
      }
      await Promise.all([fetchDashboard(token), onDataMutated()]);
      onNotify('تنظیمات کلینیک و لینک واتساپ ذخیره و در سایت منتشر شد.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'خطا در ذخیره تنظیمات.', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveBranch = async (branch: Branch) => {
    setSavingBranchId(branch.id);
    try {
      const res = await fetch(`/api/admin/branches/${encodeURIComponent(branch.id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(branch),
      });
      if (!res.ok) throw new Error();
      await Promise.all([fetchDashboard(token), onDataMutated()]);
      onNotify(`اطلاعات ${branch.name} با موفقیت ذخیره شد.`);
    } catch {
      onNotify('خطا در ذخیره اطلاعات شعبه.', 'error');
    } finally {
      setSavingBranchId(null);
    }
  };

  const handleSaveService = async (e: FormEvent) => {
    e.preventDefault();
    setSavingService(true);
    try {
      const res = await fetch('/api/admin/services', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(serviceForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'خطا');
      setServiceForm({
        id: '',
        title: '',
        category: 'درمان تخصصی ناخن',
        description: '',
        durationMinutes: 45,
        priceText: 'تعیین پس از ارزیابی حضوری',
        sortOrder: 10,
        isActive: true,
      });
      await Promise.all([fetchDashboard(token), onDataMutated()]);
      onNotify('خدمت با موفقیت در دیتابیس ذخیره شد.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'خطا در ذخیره خدمت.', 'error');
    } finally {
      setSavingService(false);
    }
  };

  const handleDeleteService = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/services/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error();
      await Promise.all([fetchDashboard(token), onDataMutated()]);
      onNotify('خدمت حذف شد.');
    } catch {
      onNotify('خطا در حذف خدمت.', 'error');
    }
  };

  const handleFileUpload = async (
    e: ChangeEvent<HTMLInputElement>,
    field: 'beforeImageUrl' | 'afterImageUrl' | 'singleImageUrl'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      onNotify('حجم تصویر نباید بیشتر از ۴ مگابایت باشد.', 'error');
      return;
    }

    setUploadingField(field);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('File read error'));
        reader.readAsDataURL(file);
      });

      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ dataUrl }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'خطا در آپلود');

      setGalleryForm((prev) => ({ ...prev, [field]: data.url }));
      onNotify('تصویر با موفقیت روی سرور بارگذاری شد.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'خطا در آپلود تصویر.', 'error');
    } finally {
      setUploadingField(null);
      e.target.value = '';
    }
  };

  const handleCreateGalleryItem = async (e: FormEvent) => {
    e.preventDefault();
    if (!galleryForm.consentConfirmed) {
      onNotify('لطفاً رضایت مراجعه‌کننده برای انتشار تصویر را تأیید کنید.', 'error');
      return;
    }

    setSavingGallery(true);
    try {
      const payload =
        galleryMode === 'before_after'
          ? {
              title: galleryForm.title,
              category: galleryForm.category,
              description: galleryForm.description,
              beforeImageUrl: galleryForm.beforeImageUrl,
              afterImageUrl: galleryForm.afterImageUrl,
              singleImageUrl: '',
              consentConfirmed: galleryForm.consentConfirmed,
            }
          : {
              title: galleryForm.title,
              category: galleryForm.category,
              description: galleryForm.description,
              beforeImageUrl: '',
              afterImageUrl: '',
              singleImageUrl: galleryForm.singleImageUrl,
              consentConfirmed: galleryForm.consentConfirmed,
            };

      const res = await fetch('/api/admin/gallery', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'خطا در ثبت گالری');

      setGalleryForm({
        title: '',
        category: 'ingrown',
        description: '',
        beforeImageUrl: '',
        afterImageUrl: '',
        singleImageUrl: '',
        consentConfirmed: false,
      });
      await Promise.all([fetchDashboard(token), onDataMutated()]);
      onNotify('نمونه‌کار با موفقیت به گالری سایت اضافه شد.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'خطا در ثبت نمونه‌کار.', 'error');
    } finally {
      setSavingGallery(false);
    }
  };

  const handleDeleteGalleryItem = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/gallery/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error();
      await Promise.all([fetchDashboard(token), onDataMutated()]);
      onNotify('آیتم از گالری حذف شد.');
    } catch {
      onNotify('خطا در حذف آیتم گالری.', 'error');
    }
  };

  // ---------------------------------------------------------------------------
  // Unauthenticated View: Bootstrap First-Run Admin OR Login Form
  // ---------------------------------------------------------------------------
  if (!token) {
    const needsFirstRunSetup = authStatus && !authStatus.hasEnvAdmin && !authStatus.isClaimed;

    return (
      <section className="min-h-[calc(100vh-4rem)] bg-[#0B0B0D] text-white flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-[#C89B3C]/30 bg-[#141418] p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#C89B3C]/15 text-[#E2C275]">
                <Lock className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-white">
                  {needsFirstRunSetup ? 'راه‌اندازی اولیه حساب مدیر' : 'ورود به پنل مدیریت کلینیک'}
                </h1>
                <p className="text-xs text-neutral-400 mt-0.5">
                  کلینیک پودولوژی الهه سعادت‌مندی
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onBackToSite}
              className="text-xs text-neutral-400 hover:text-[#E2C275] inline-flex items-center gap-1 cursor-pointer"
            >
              <ArrowRight className="h-3.5 w-3.5" />
              <span>بازگشت</span>
            </button>
          </div>

          {authLoading ? (
            <div className="py-10 flex items-center justify-center gap-2 text-sm text-neutral-300">
              <Loader2 className="h-5 w-5 animate-spin text-[#C89B3C]" />
              <span>در حال بررسی امنیت سرور...</span>
            </div>
          ) : (
            <form onSubmit={needsFirstRunSetup ? handleBootstrap : handleLogin} className="space-y-4">
              {needsFirstRunSetup && (
                <p className="rounded-xl border border-[#C89B3C]/30 bg-[#C89B3C]/10 p-3.5 text-xs text-[#E2C275] leading-relaxed">
                  برای امنیت کامل، رمز مدیر در کد ذخیره نشده است. یک‌بار ایمیل و رمز عبور دلخواه خود را ثبت کنید تا پنل مدیریت قفل و اختصاصی شود.
                </p>
              )}

              {authError && (
                <p className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
                  {authError}
                </p>
              )}

              <div className="space-y-1.5">
                <label htmlFor="admin-email" className="block text-xs font-semibold text-neutral-300">
                  ایمیل مدیر
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  dir="ltr"
                  placeholder="admin@clinic.ir"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#0B0B0D] px-4 py-3 text-sm text-white text-left focus:border-[#C89B3C] focus:outline-none min-h-[46px]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="admin-password" className="block text-xs font-semibold text-neutral-300">
                  رمز عبور
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  dir="ltr"
                  placeholder="حداقل ۸ کاراکتر"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#0B0B0D] px-4 py-3 text-sm text-white text-left focus:border-[#C89B3C] focus:outline-none min-h-[46px]"
                />
              </div>

              {needsFirstRunSetup && (
                <div className="space-y-1.5">
                  <label htmlFor="admin-password-confirm" className="block text-xs font-semibold text-neutral-300">
                    تکرار رمز عبور
                  </label>
                  <input
                    id="admin-password-confirm"
                    type="password"
                    required
                    dir="ltr"
                    placeholder="تکرار رمز عبور"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#0B0B0D] px-4 py-3 text-sm text-white text-left focus:border-[#C89B3C] focus:outline-none min-h-[46px]"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={submittingAuth}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#C89B3C] px-5 py-3 text-sm font-bold text-[#0B0B0D] hover:bg-[#D8AD50] transition-colors cursor-pointer min-h-[48px]"
              >
                {submittingAuth ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ShieldCheck className="h-4 w-4" />
                )}
                <span>
                  {needsFirstRunSetup ? 'ثبت مدیر و ورود به پنل' : 'ورود امن به پنل مدیریت'}
                </span>
              </button>
            </form>
          )}
        </div>
      </section>
    );
  }

  // ---------------------------------------------------------------------------
  // Authenticated Admin Dashboard
  // ---------------------------------------------------------------------------
  const appointments = dashboard?.appointments || [];
  const filteredAppointments = appointments.filter((apt) => {
    if (statusFilter !== 'all' && apt.status !== statusFilter) return false;
    if (branchFilter !== 'all' && apt.branchId !== branchFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      return (
        apt.patientName.toLowerCase().includes(q) ||
        apt.patientPhone.includes(q) ||
        apt.trackingCode.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const pendingCount = appointments.filter((a) => a.status === 'pending').length;
  const confirmedCount = appointments.filter((a) => a.status === 'confirmed' || a.status === 'completed').length;

  return (
    <section className="min-h-[calc(100vh-4rem)] bg-[#0E0E11] text-white py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-8">
        {/* Top Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <p className="text-xs text-[#E2C275]">
              مدیریت کلینیک · {adminEmail} · دیتابیس: {dashboard?.databaseMode === 'supabase' ? 'Supabase PostgreSQL' : 'SQLite سرور'}
            </p>
            <h1 className="text-2xl font-bold text-white mt-1">پنل مدیریت کلینیک الهه سعادت‌مندی</h1>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-4 py-2 text-xs sm:text-sm font-medium text-neutral-200 hover:border-[#C89B3C]/50 cursor-pointer min-h-[40px]"
            >
              <ArrowRight className="h-4 w-4" />
              <span>مشاهده سایت</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2 text-xs sm:text-sm font-medium text-red-200 hover:bg-red-500/20 cursor-pointer min-h-[40px]"
            >
              <LogOut className="h-4 w-4" />
              <span>خروج</span>
            </button>
          </div>
        </div>

        {/* Real Database KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-white/10 bg-[#16161B] p-4">
            <p className="text-xs text-neutral-400">کل نوبت‌های ثبت‌شده</p>
            <p className="text-2xl font-bold text-white mt-1 tabular-nums">{toPersianDigits(appointments.length)}</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#16161B] p-4">
            <p className="text-xs text-neutral-400">در انتظار تأیید</p>
            <p className="text-2xl font-bold text-[#E2C275] mt-1 tabular-nums">{toPersianDigits(pendingCount)}</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#16161B] p-4">
            <p className="text-xs text-neutral-400">تأیید و انجام‌شده</p>
            <p className="text-2xl font-bold text-emerald-400 mt-1 tabular-nums">{toPersianDigits(confirmedCount)}</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#16161B] p-4">
            <p className="text-xs text-neutral-400">نمونه‌کارهای گالری</p>
            <p className="text-2xl font-bold text-white mt-1 tabular-nums">
              {toPersianDigits(dashboard?.gallery.length || 0)}
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-white/10">
          {[
            { id: 'appointments' as AdminTab, label: 'مدیریت نوبت‌ها', icon: Calendar },
            { id: 'settings' as AdminTab, label: 'واتساپ، تماس و لینک‌ها', icon: Settings },
            { id: 'branches' as AdminTab, label: 'شعب کاشانی و پاسداران', icon: MapPin },
            { id: 'services' as AdminTab, label: 'خدمات و تعرفه‌ها', icon: BriefcaseMedical },
            { id: 'gallery' as AdminTab, label: 'گالری قبل و بعد', icon: Images },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[42px] ${
                  active
                    ? 'bg-[#C89B3C] text-[#0B0B0D] font-bold'
                    : 'bg-[#16161B] text-neutral-300 border border-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {loadingDashboard && !dashboard ? (
          <div className="py-16 flex items-center justify-center gap-2 text-sm text-neutral-400">
            <Loader2 className="h-5 w-5 animate-spin text-[#C89B3C]" />
            <span>در حال دریافت اطلاعات از دیتابیس...</span>
          </div>
        ) : (
          <>
            {/* TAB 1: APPOINTMENTS */}
            {activeTab === 'appointments' && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <input
                    type="search"
                    placeholder="جستجو با نام، موبایل یا کد پیگیری..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="rounded-xl border border-white/15 bg-[#16161B] px-4 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:border-[#C89B3C] focus:outline-none min-h-[44px]"
                  />
                  <select
                    value={branchFilter}
                    onChange={(e) => setBranchFilter(e.target.value)}
                    className="rounded-xl border border-white/15 bg-[#16161B] px-4 py-2.5 text-sm text-white focus:border-[#C89B3C] focus:outline-none min-h-[44px]"
                  >
                    <option value="all">همه شعب</option>
                    {branchesForm.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as AppointmentStatus | 'all')}
                    className="rounded-xl border border-white/15 bg-[#16161B] px-4 py-2.5 text-sm text-white focus:border-[#C89B3C] focus:outline-none min-h-[44px]"
                  >
                    <option value="all">همه وضعیت‌ها</option>
                    <option value="pending">در انتظار تأیید</option>
                    <option value="confirmed">تأیید شده</option>
                    <option value="completed">انجام شده</option>
                    <option value="cancelled">لغو شده</option>
                  </select>
                </div>

                {filteredAppointments.length === 0 ? (
                  <div className="rounded-2xl border border-white/10 bg-[#16161B] p-10 text-center text-sm text-neutral-400">
                    هیچ نوبتی مطابق فیلتر انتخاب‌شده یافت نشد.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredAppointments.map((apt) => {
                      const statusMeta = STATUS_LABELS[apt.status];
                      const waPatient = normalizeWhatsappLink(apt.patientPhone);
                      return (
                        <div
                          key={apt.id}
                          className="rounded-2xl border border-white/10 bg-[#16161B] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                        >
                          <div className="space-y-2">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <span className="font-bold text-base text-white">{apt.patientName}</span>
                              <span className="text-xs text-[#E2C275] tabular-nums" dir="ltr">
                                {apt.trackingCode}
                              </span>
                              <span className={`text-[11px] font-medium px-2.5 py-0.5 rounded border ${statusMeta.className}`}>
                                {statusMeta.label}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-neutral-300">
                              <span dir="ltr" className="tabular-nums font-medium">
                                {toPersianDigits(apt.patientPhone)}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{apt.branchName}</span>
                              <span aria-hidden="true">·</span>
                              <span>{apt.serviceName}</span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums text-[#E2C275]">
                                {formatJalaliDate(apt.appointmentDate)} — ساعت {toPersianDigits(apt.appointmentTime)}
                              </span>
                            </div>

                            {apt.notes && (
                              <p className="text-xs text-neutral-400">یادداشت مراجعه‌کننده: {apt.notes}</p>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <a
                              href={normalizeTelHref(apt.patientPhone)}
                              className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-2 text-xs text-white hover:border-[#C89B3C] min-h-[38px]"
                            >
                              <Phone className="h-3.5 w-3.5 text-[#C89B3C]" />
                              <span>تماس</span>
                            </a>
                            {waPatient && (
                              <a
                                href={waPatient}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-2 text-xs text-white hover:border-[#C89B3C] min-h-[38px]"
                              >
                                <MessageCircle className="h-3.5 w-3.5 text-[#C89B3C]" />
                                <span>واتساپ</span>
                              </a>
                            )}
                            {apt.status !== 'confirmed' && (
                              <button
                                type="button"
                                onClick={() => handleAppointmentStatus(apt.id, 'confirmed')}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600/20 border border-emerald-500/40 px-3 py-2 text-xs font-medium text-emerald-300 hover:bg-emerald-600/30 cursor-pointer min-h-[38px]"
                              >
                                <Check className="h-3.5 w-3.5" />
                                <span>تأیید</span>
                              </button>
                            )}
                            {apt.status !== 'completed' && (
                              <button
                                type="button"
                                onClick={() => handleAppointmentStatus(apt.id, 'completed')}
                                className="inline-flex items-center gap-1 rounded-lg bg-sky-600/20 border border-sky-500/40 px-3 py-2 text-xs font-medium text-sky-300 hover:bg-sky-600/30 cursor-pointer min-h-[38px]"
                              >
                                <span>انجام شد</span>
                              </button>
                            )}
                            {apt.status !== 'cancelled' && (
                              <button
                                type="button"
                                onClick={() => handleAppointmentStatus(apt.id, 'cancelled')}
                                className="inline-flex items-center gap-1 rounded-lg bg-amber-600/20 border border-amber-500/40 px-3 py-2 text-xs font-medium text-amber-300 hover:bg-amber-600/30 cursor-pointer min-h-[38px]"
                              >
                                <X className="h-3.5 w-3.5" />
                                <span>لغو</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDeleteAppointment(apt.id)}
                              aria-label="حذف نوبت"
                              className="inline-flex items-center justify-center rounded-lg border border-red-500/30 p-2 text-red-300 hover:bg-red-500/20 cursor-pointer min-h-[38px] min-w-[38px]"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: CLINIC & WHATSAPP SETTINGS */}
            {activeTab === 'settings' && settingsForm && (
              <form
                onSubmit={handleSaveSettings}
                className="rounded-2xl border border-white/10 bg-[#16161B] p-6 sm:p-8 space-y-6"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-neutral-300">
                      شماره واتساپ کلینیک (فرمت بین‌المللی بدون +)
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={settingsForm.whatsappNumber}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, whatsappNumber: e.target.value })
                      }
                      placeholder="989124120929"
                      className="w-full rounded-xl border border-white/15 bg-[#0B0B0D] px-4 py-3 text-sm text-white text-left focus:border-[#C89B3C] focus:outline-none min-h-[46px]"
                    />
                    <p className="text-xs text-[#E2C275]" dir="ltr">
                      لینک نهایی: {normalizeWhatsappLink(settingsForm.whatsappNumber) || '—'}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-neutral-300">
                      شماره تماس کلینیک (برای دکمه تماس و کپی شماره)
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={settingsForm.phoneNumber}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, phoneNumber: e.target.value })
                      }
                      placeholder="09124120929"
                      className="w-full rounded-xl border border-white/15 bg-[#0B0B0D] px-4 py-3 text-sm text-white text-left focus:border-[#C89B3C] focus:outline-none min-h-[46px]"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-neutral-300">
                      لینک پروفایل اینستاگرام
                    </label>
                    <input
                      type="url"
                      dir="ltr"
                      value={settingsForm.instagramUrl}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, instagramUrl: e.target.value })
                      }
                      placeholder="https://instagram.com/your_page"
                      className="w-full rounded-xl border border-white/15 bg-[#0B0B0D] px-4 py-3 text-sm text-white text-left focus:border-[#C89B3C] focus:outline-none min-h-[46px]"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-neutral-300">
                      لینک پیام دایرکت اینستاگرام
                    </label>
                    <input
                      type="url"
                      dir="ltr"
                      value={settingsForm.instagramDmUrl}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, instagramDmUrl: e.target.value })
                      }
                      placeholder="https://ig.me/m/your_page"
                      className="w-full rounded-xl border border-white/15 bg-[#0B0B0D] px-4 py-3 text-sm text-white text-left focus:border-[#C89B3C] focus:outline-none min-h-[46px]"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-neutral-300">
                      عنوان رسمی کلینیک
                    </label>
                    <input
                      type="text"
                      value={settingsForm.clinicName}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, clinicName: e.target.value })
                      }
                      className="w-full rounded-xl border border-white/15 bg-[#0B0B0D] px-4 py-3 text-sm text-white focus:border-[#C89B3C] focus:outline-none min-h-[46px]"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-neutral-300">
                      ساعت‌های نوبت‌دهی (با کاما جدا کنید)
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={slotsText}
                      onChange={(e) => setSlotsText(e.target.value)}
                      placeholder="10:00, 11:00, 12:00, 14:00, 15:00"
                      className="w-full rounded-xl border border-white/15 bg-[#0B0B0D] px-4 py-3 text-sm text-white text-left focus:border-[#C89B3C] focus:outline-none min-h-[46px]"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-neutral-300">
                    متن معرفی کلینیک در صفحه اول
                  </label>
                  <textarea
                    rows={3}
                    value={settingsForm.aboutText}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, aboutText: e.target.value })
                    }
                    className="w-full rounded-xl border border-white/15 bg-[#0B0B0D] px-4 py-3 text-sm text-white focus:border-[#C89B3C] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingSettings}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#C89B3C] px-6 py-3 text-sm font-bold text-[#0B0B0D] hover:bg-[#D8AD50] cursor-pointer min-h-[46px]"
                >
                  {savingSettings && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>ذخیره تنظیمات کلینیک</span>
                </button>
              </form>
            )}

            {/* TAB 3: BRANCHES */}
            {activeTab === 'branches' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {branchesForm.map((branch) => (
                  <div
                    key={branch.id}
                    className="rounded-2xl border border-white/10 bg-[#16161B] p-6 space-y-4"
                  >
                    <div className="flex items-center justify-between border-b border-white/10 pb-3">
                      <h3 className="text-lg font-bold text-white">{branch.name}</h3>
                      <label className="inline-flex items-center gap-2 text-xs text-neutral-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={branch.isActive}
                          onChange={(e) =>
                            setBranchesForm((prev) =>
                              prev.map((b) =>
                                b.id === branch.id ? { ...b, isActive: e.target.checked } : b
                              )
                            )
                          }
                          className="h-4 w-4 accent-[#C89B3C]"
                        />
                        <span>شعبه فعال</span>
                      </label>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs text-neutral-300">نشانی دقیق شعبه</label>
                      <textarea
                        rows={2}
                        placeholder="نشانی کامل پستی و پلاک را وارد کنید..."
                        value={branch.exactAddress}
                        onChange={(e) =>
                          setBranchesForm((prev) =>
                            prev.map((b) =>
                              b.id === branch.id ? { ...b, exactAddress: e.target.value } : b
                            )
                          )
                        }
                        className="w-full rounded-xl border border-white/15 bg-[#0B0B0D] px-4 py-2.5 text-sm text-white focus:border-[#C89B3C] focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs text-neutral-300">ساعات کاری شعبه</label>
                      <input
                        type="text"
                        placeholder="مثال: شنبه تا پنج‌شنبه ۱۰ الی ۱۹"
                        value={branch.workingHours}
                        onChange={(e) =>
                          setBranchesForm((prev) =>
                            prev.map((b) =>
                              b.id === branch.id ? { ...b, workingHours: e.target.value } : b
                            )
                          )
                        }
                        className="w-full rounded-xl border border-white/15 bg-[#0B0B0D] px-4 py-2.5 text-sm text-white focus:border-[#C89B3C] focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs text-neutral-300">تلفن اختصاصی شعبه (اختیاری)</label>
                      <input
                        type="text"
                        dir="ltr"
                        placeholder="021..."
                        value={branch.phoneNumber}
                        onChange={(e) =>
                          setBranchesForm((prev) =>
                            prev.map((b) =>
                              b.id === branch.id ? { ...b, phoneNumber: e.target.value } : b
                            )
                          )
                        }
                        className="w-full rounded-xl border border-white/15 bg-[#0B0B0D] px-4 py-2.5 text-sm text-white text-left focus:border-[#C89B3C] focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs text-neutral-300">لینک نقشه گوگل</label>
                      <input
                        type="url"
                        dir="ltr"
                        placeholder="https://maps.google.com/..."
                        value={branch.googleMapsUrl}
                        onChange={(e) =>
                          setBranchesForm((prev) =>
                            prev.map((b) =>
                              b.id === branch.id ? { ...b, googleMapsUrl: e.target.value } : b
                            )
                          )
                        }
                        className="w-full rounded-xl border border-white/15 bg-[#0B0B0D] px-4 py-2.5 text-sm text-white text-left focus:border-[#C89B3C] focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs text-neutral-300">لینک مسیریابی (Directions)</label>
                      <input
                        type="url"
                        dir="ltr"
                        placeholder="https://www.google.com/maps/dir/..."
                        value={branch.directionsUrl}
                        onChange={(e) =>
                          setBranchesForm((prev) =>
                            prev.map((b) =>
                              b.id === branch.id ? { ...b, directionsUrl: e.target.value } : b
                            )
                          )
                        }
                        className="w-full rounded-xl border border-white/15 bg-[#0B0B0D] px-4 py-2.5 text-sm text-white text-left focus:border-[#C89B3C] focus:outline-none"
                      />
                    </div>

                    <button
                      type="button"
                      disabled={savingBranchId === branch.id}
                      onClick={() => handleSaveBranch(branch)}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#C89B3C] px-5 py-2.5 text-sm font-bold text-[#0B0B0D] hover:bg-[#D8AD50] cursor-pointer min-h-[44px]"
                    >
                      {savingBranchId === branch.id && <Loader2 className="h-4 w-4 animate-spin" />}
                      <span>ذخیره اطلاعات {branch.name}</span>
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* TAB 4: SERVICES */}
            {activeTab === 'services' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <form
                  onSubmit={handleSaveService}
                  className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#16161B] p-6 space-y-4 h-fit"
                >
                  <h3 className="text-base font-bold text-white border-b border-white/10 pb-3">
                    {serviceForm.id ? 'ویرایش خدمت' : 'افزودن خدمت جدید'}
                  </h3>

                  <div className="space-y-1.5">
                    <label className="block text-xs text-neutral-300">عنوان خدمت *</label>
                    <input
                      type="text"
                      required
                      value={serviceForm.title}
                      onChange={(e) => setServiceForm({ ...serviceForm, title: e.target.value })}
                      className="w-full rounded-xl border border-white/15 bg-[#0B0B0D] px-4 py-2.5 text-sm text-white focus:border-[#C89B3C] focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="block text-xs text-neutral-300">دسته‌بندی *</label>
                      <input
                        type="text"
                        required
                        value={serviceForm.category}
                        onChange={(e) => setServiceForm({ ...serviceForm, category: e.target.value })}
                        className="w-full rounded-xl border border-white/15 bg-[#0B0B0D] px-4 py-2.5 text-sm text-white focus:border-[#C89B3C] focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs text-neutral-300">مدت زمان (دقیقه)</label>
                      <input
                        type="number"
                        min={15}
                        max={240}
                        value={serviceForm.durationMinutes}
                        onChange={(e) =>
                          setServiceForm({ ...serviceForm, durationMinutes: Number(e.target.value) })
                        }
                        className="w-full rounded-xl border border-white/15 bg-[#0B0B0D] px-4 py-2.5 text-sm text-white focus:border-[#C89B3C] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs text-neutral-300">تعرفه / قیمت نمایشی</label>
                    <input
                      type="text"
                      value={serviceForm.priceText}
                      onChange={(e) => setServiceForm({ ...serviceForm, priceText: e.target.value })}
                      placeholder="مثال: ۱,۲۰۰,۰۰۰ تومان یا تعیین پس از ارزیابی"
                      className="w-full rounded-xl border border-white/15 bg-[#0B0B0D] px-4 py-2.5 text-sm text-white focus:border-[#C89B3C] focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs text-neutral-300">توضیحات خدمت *</label>
                    <textarea
                      rows={3}
                      required
                      value={serviceForm.description}
                      onChange={(e) => setServiceForm({ ...serviceForm, description: e.target.value })}
                      className="w-full rounded-xl border border-white/15 bg-[#0B0B0D] px-4 py-2.5 text-sm text-white focus:border-[#C89B3C] focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      disabled={savingService}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#C89B3C] px-5 py-2.5 text-sm font-bold text-[#0B0B0D] hover:bg-[#D8AD50] cursor-pointer min-h-[44px]"
                    >
                      {savingService ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                      <span>{serviceForm.id ? 'ذخیره تغییرات' : 'افزودن خدمت'}</span>
                    </button>
                    {serviceForm.id && (
                      <button
                        type="button"
                        onClick={() =>
                          setServiceForm({
                            id: '',
                            title: '',
                            category: 'درمان تخصصی ناخن',
                            description: '',
                            durationMinutes: 45,
                            priceText: 'تعیین پس از ارزیابی حضوری',
                            sortOrder: 10,
                            isActive: true,
                          })
                        }
                        className="rounded-xl border border-white/15 px-4 py-2.5 text-xs text-neutral-300 cursor-pointer"
                      >
                        انصراف
                      </button>
                    )}
                  </div>
                </form>

                <div className="lg:col-span-7 space-y-3">
                  {(dashboard?.services || []).map((srv) => (
                    <div
                      key={srv.id}
                      className="rounded-2xl border border-white/10 bg-[#16161B] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <p className="text-xs text-[#E2C275]">
                          {srv.category} · {toPersianDigits(srv.durationMinutes)} دقیقه · {srv.priceText}
                        </p>
                        <h4 className="text-base font-bold text-white">{srv.title}</h4>
                        <p className="text-xs text-neutral-400">{srv.description}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setServiceForm(srv)}
                          className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-white hover:border-[#C89B3C] cursor-pointer min-h-[36px]"
                        >
                          ویرایش
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteService(srv.id)}
                          aria-label="حذف خدمت"
                          className="rounded-lg border border-red-500/30 p-2 text-red-300 hover:bg-red-500/20 cursor-pointer min-h-[36px]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 5: GALLERY */}
            {activeTab === 'gallery' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <form
                  onSubmit={handleCreateGalleryItem}
                  className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#16161B] p-6 space-y-4 h-fit"
                >
                  <h3 className="text-base font-bold text-white border-b border-white/10 pb-3">
                    افزودن نمونه‌کار جدید به گالری
                  </h3>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setGalleryMode('before_after')}
                      className={`rounded-lg py-2 text-xs font-medium cursor-pointer border ${
                        galleryMode === 'before_after'
                          ? 'border-[#C89B3C] bg-[#C89B3C]/15 text-[#E2C275]'
                          : 'border-white/10 bg-[#0B0B0D] text-neutral-400'
                      }`}
                    >
                      تصویر قبل و بعد
                    </button>
                    <button
                      type="button"
                      onClick={() => setGalleryMode('single')}
                      className={`rounded-lg py-2 text-xs font-medium cursor-pointer border ${
                        galleryMode === 'single'
                          ? 'border-[#C89B3C] bg-[#C89B3C]/15 text-[#E2C275]'
                          : 'border-white/10 bg-[#0B0B0D] text-neutral-400'
                      }`}
                    >
                      تصویر تکی
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs text-neutral-300">عنوان نمونه‌کار *</label>
                    <input
                      type="text"
                      required
                      value={galleryForm.title}
                      onChange={(e) => setGalleryForm({ ...galleryForm, title: e.target.value })}
                      placeholder="مثال: اصلاح ناخن فرورفته با ارتونیکسی"
                      className="w-full rounded-xl border border-white/15 bg-[#0B0B0D] px-4 py-2.5 text-sm text-white focus:border-[#C89B3C] focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs text-neutral-300">دسته‌بندی *</label>
                    <select
                      value={galleryForm.category}
                      onChange={(e) =>
                        setGalleryForm({ ...galleryForm, category: e.target.value as GalleryCategory })
                      }
                      className="w-full rounded-xl border border-white/15 bg-[#0B0B0D] px-4 py-2.5 text-sm text-white focus:border-[#C89B3C] focus:outline-none"
                    >
                      {GALLERY_CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {galleryMode === 'before_after' ? (
                    <div className="space-y-3">
                      <div className="space-y-1.5">
                        <label className="block text-xs text-neutral-300">تصویر قبل درمان *</label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            dir="ltr"
                            placeholder="آدرس تصویر یا آپلود از دستگاه"
                            value={galleryForm.beforeImageUrl}
                            onChange={(e) =>
                              setGalleryForm({ ...galleryForm, beforeImageUrl: e.target.value })
                            }
                            className="flex-1 rounded-xl border border-white/15 bg-[#0B0B0D] px-3 py-2 text-xs text-white text-left"
                          />
                          <label className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs text-white hover:bg-white/20 cursor-pointer shrink-0">
                            {uploadingField === 'beforeImageUrl' ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Upload className="h-3.5 w-3.5 text-[#C89B3C]" />
                            )}
                            <span>آپلود</span>
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              className="hidden"
                              onChange={(e) => handleFileUpload(e, 'beforeImageUrl')}
                            />
                          </label>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-xs text-neutral-300">تصویر بعد درمان *</label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            dir="ltr"
                            placeholder="آدرس تصویر یا آپلود از دستگاه"
                            value={galleryForm.afterImageUrl}
                            onChange={(e) =>
                              setGalleryForm({ ...galleryForm, afterImageUrl: e.target.value })
                            }
                            className="flex-1 rounded-xl border border-white/15 bg-[#0B0B0D] px-3 py-2 text-xs text-white text-left"
                          />
                          <label className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs text-white hover:bg-white/20 cursor-pointer shrink-0">
                            {uploadingField === 'afterImageUrl' ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Upload className="h-3.5 w-3.5 text-[#C89B3C]" />
                            )}
                            <span>آپلود</span>
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              className="hidden"
                              onChange={(e) => handleFileUpload(e, 'afterImageUrl')}
                            />
                          </label>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <label className="block text-xs text-neutral-300">تصویر نمونه‌کار *</label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          dir="ltr"
                          placeholder="آدرس تصویر یا آپلود از دستگاه"
                          value={galleryForm.singleImageUrl}
                          onChange={(e) =>
                            setGalleryForm({ ...galleryForm, singleImageUrl: e.target.value })
                          }
                          className="flex-1 rounded-xl border border-white/15 bg-[#0B0B0D] px-3 py-2 text-xs text-white text-left"
                        />
                        <label className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs text-white hover:bg-white/20 cursor-pointer shrink-0">
                          {uploadingField === 'singleImageUrl' ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Upload className="h-3.5 w-3.5 text-[#C89B3C]" />
                          )}
                          <span>آپلود</span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="hidden"
                            onChange={(e) => handleFileUpload(e, 'singleImageUrl')}
                          />
                        </label>
                      </div>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label className="block text-xs text-neutral-300">توضیحات روند درمان</label>
                    <textarea
                      rows={2}
                      value={galleryForm.description}
                      onChange={(e) => setGalleryForm({ ...galleryForm, description: e.target.value })}
                      className="w-full rounded-xl border border-white/15 bg-[#0B0B0D] px-4 py-2.5 text-sm text-white focus:border-[#C89B3C] focus:outline-none"
                    />
                  </div>

                  <label className="flex items-start gap-2.5 text-xs text-neutral-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={galleryForm.consentConfirmed}
                      onChange={(e) =>
                        setGalleryForm({ ...galleryForm, consentConfirmed: e.target.checked })
                      }
                      className="mt-0.5 h-4 w-4 accent-[#C89B3C]"
                    />
                    <span>تأیید می‌کنم این تصویر با رضایت مراجعه‌کننده ثبت شده است.</span>
                  </label>

                  <button
                    type="submit"
                    disabled={savingGallery}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#C89B3C] px-5 py-3 text-sm font-bold text-[#0B0B0D] hover:bg-[#D8AD50] cursor-pointer min-h-[46px]"
                  >
                    {savingGallery ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                    <span>انتشار در گالری سایت</span>
                  </button>
                </form>

                <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 h-fit">
                  {(dashboard?.gallery || []).map((item) => {
                    const thumb = item.singleImageUrl || item.afterImageUrl || item.beforeImageUrl;
                    return (
                      <div
                        key={item.id}
                        className="rounded-2xl border border-white/10 bg-[#16161B] overflow-hidden flex flex-col justify-between"
                      >
                        <div className="aspect-[4/3] bg-black overflow-hidden">
                          <img
                            src={thumb}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="p-4 flex items-start justify-between gap-3">
                          <div>
                            <p className="text-[11px] text-[#E2C275]">
                              {item.beforeImageUrl && item.afterImageUrl ? 'قبل و بعد درمان' : 'تصویر کلینیک'}
                            </p>
                            <h4 className="text-sm font-bold text-white mt-0.5">{item.title}</h4>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteGalleryItem(item.id)}
                            aria-label="حذف تصویر"
                            className="rounded-lg border border-red-500/30 p-2 text-red-300 hover:bg-red-500/20 cursor-pointer shrink-0"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
