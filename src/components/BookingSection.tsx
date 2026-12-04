import { useState, useEffect, type FormEvent } from 'react';
import { CalendarCheck, CheckCircle2, Clock, MapPin, MessageCircle, AlertCircle, Loader2 } from 'lucide-react';
import type { Branch, ClinicSettings, ServiceItem } from '../types/clinic';
import {
  formatJalaliDate,
  getUpcomingBookingDays,
  isValidIranMobile,
  normalizeIranMobile,
  normalizeWhatsappLink,
  toPersianDigits,
} from '../utils/jalali';

interface BookingSectionProps {
  branches: Branch[];
  services: ServiceItem[];
  settings: ClinicSettings;
  preselectedBranchId: string;
  preselectedServiceId: string;
}

interface BookingReceipt {
  id: string;
  trackingCode: string;
  branchName: string;
  serviceName: string;
  appointmentDate: string;
  appointmentTime: string;
}

export function BookingSection({
  branches,
  services,
  settings,
  preselectedBranchId,
  preselectedServiceId,
}: BookingSectionProps) {
  const days = getUpcomingBookingDays(14);
  const activeBranches = branches.filter((b) => b.isActive);

  const [branchId, setBranchId] = useState(preselectedBranchId || activeBranches[0]?.id || 'kashani');
  const [serviceId, setServiceId] = useState(preselectedServiceId || services[0]?.id || '');
  const [appointmentDate, setAppointmentDate] = useState(days[0]?.iso || '');
  const [appointmentTime, setAppointmentTime] = useState('');
  const [patientName, setPatientName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [notes, setNotes] = useState('');

  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [receipt, setReceipt] = useState<BookingReceipt | null>(null);

  useEffect(() => {
    if (preselectedBranchId) setBranchId(preselectedBranchId);
  }, [preselectedBranchId]);

  useEffect(() => {
    if (preselectedServiceId) setServiceId(preselectedServiceId);
  }, [preselectedServiceId]);

  useEffect(() => {
    if (!serviceId && services.length > 0) {
      setServiceId(services[0].id);
    }
  }, [services, serviceId]);

  const fetchAvailability = async (bId: string, date: string) => {
    if (!bId || !date) return;
    setLoadingSlots(true);
    try {
      const res = await fetch(
        `/api/availability?branchId=${encodeURIComponent(bId)}&date=${encodeURIComponent(date)}`
      );
      if (res.ok) {
        const data = (await res.json()) as { bookedTimes: string[] };
        setBookedSlots(data.bookedTimes || []);
      }
    } catch {
      // Fallback silently; server also enforces slot uniqueness on submit
    } finally {
      setLoadingSlots(false);
    }
  };

  useEffect(() => {
    setAppointmentTime('');
    void fetchAvailability(branchId, appointmentDate);
  }, [branchId, appointmentDate]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedName = patientName.trim();
    if (trimmedName.length < 3) {
      setErrorMsg('لطفاً نام و نام خانوادگی خود را کامل وارد کنید.');
      return;
    }

    const normalizedPhone = normalizeIranMobile(patientPhone);
    if (!isValidIranMobile(normalizedPhone)) {
      setErrorMsg('شماره موبایل باید با ۰۹ شروع شده و ۱۱ رقم باشد (مثال: ۰۹۱۲۳۴۵۶۷۸۹).');
      return;
    }

    if (!branchId || !serviceId || !appointmentDate || !appointmentTime) {
      setErrorMsg('لطفاً شعبه، خدمت، تاریخ و ساعت نوبت را انتخاب کنید.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientName: trimmedName,
          patientPhone: normalizedPhone,
          branchId,
          serviceId,
          appointmentDate,
          appointmentTime,
          notes: notes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'خطا در ثبت نوبت. لطفاً دوباره تلاش کنید.');
        void fetchAvailability(branchId, appointmentDate);
        return;
      }

      setReceipt(data.appointment as BookingReceipt);
      void fetchAvailability(branchId, appointmentDate);
    } catch {
      setErrorMsg('ارتباط با سرور برقرار نشد. لطفاً اتصال اینترنت خود را بررسی کنید.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetFormForNewBooking = () => {
    setReceipt(null);
    setAppointmentTime('');
    setNotes('');
    setErrorMsg('');
    void fetchAvailability(branchId, appointmentDate);
  };

  const whatsappBase = normalizeWhatsappLink(settings.whatsappNumber);
  const receiptWhatsappUrl =
    receipt && whatsappBase
      ? `${whatsappBase}?text=${encodeURIComponent(
          `سلام، نوبت آنلاین با کد پیگیری ${receipt.trackingCode} برای ${receipt.serviceName} در ${receipt.branchName} در تاریخ ${formatJalaliDate(
            receipt.appointmentDate
          )} ساعت ${receipt.appointmentTime} ثبت کردم.`
        )}`
      : whatsappBase;

  return (
    <section id="booking" className="py-16 lg:py-24 bg-[#111114] text-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Booking Guidance Column */}
          <div className="lg:col-span-4 space-y-6">
            <div className="space-y-3">
              <p className="text-xs font-semibold text-[#E2C275]">سیستم رزرو آنلاین نوبت</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-white text-balance">
                ثبت نوبت تخصصی در کمتر از یک دقیقه
              </h2>
              <p className="text-sm text-neutral-300 leading-relaxed">
                ساعت‌های رزرو‌شده به‌صورت خودکار بسته می‌شوند تا هیچ‌گونه تداخل یا رزرو تکراری در شعب کلینیک رخ ندهد.
              </p>
            </div>

            <div className="rounded-2xl border border-[#C89B3C]/25 bg-[#17171C] p-5 space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="h-5 w-5 text-[#C89B3C] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">انتخاب شعبه</p>
                  <p className="text-xs text-neutral-400 mt-1">
                    امکان رزرو در کلینیک آیت‌الله کاشانی و کلینیک پاسداران
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="h-5 w-5 text-[#C89B3C] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">زمان‌بندی دقیق</p>
                  <p className="text-xs text-neutral-400 mt-1">
                    مشاهده لحظه‌ای ساعت‌های آزاد و دریافت کد پیگیری اختصاصی
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-[#C89B3C] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">محرمانگی اطلاعات</p>
                  <p className="text-xs text-neutral-400 mt-1">
                    شماره تماس و مشخصات شما تنها در پنل امن کلینیک ثبت و نگهداری می‌شود.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Booking Form or Confirmation Receipt */}
          <div className="lg:col-span-8">
            {receipt ? (
              <div className="rounded-2xl border border-[#C89B3C]/40 bg-[#17171C] p-6 sm:p-8 space-y-6">
                <div className="flex items-start gap-4 border-b border-white/10 pb-6">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 shrink-0">
                    <CheckCircle2 className="h-7 w-7" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-emerald-400">نوبت شما با موفقیت در سیستم ثبت شد</p>
                    <h3 className="text-xl font-bold text-white mt-1">رسید رزرو نوبت کلینیک</h3>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div className="rounded-xl bg-[#0E0E12] border border-white/10 p-4">
                    <p className="text-xs text-neutral-400">کد پیگیری نوبت</p>
                    <p className="text-lg font-bold text-[#E2C275] mt-1 tabular-nums" dir="ltr">
                      {receipt.trackingCode}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#0E0E12] border border-white/10 p-4">
                    <p className="text-xs text-neutral-400">شعبه انتخابی</p>
                    <p className="text-base font-semibold text-white mt-1">{receipt.branchName}</p>
                  </div>
                  <div className="rounded-xl bg-[#0E0E12] border border-white/10 p-4">
                    <p className="text-xs text-neutral-400">خدمت درمانی</p>
                    <p className="text-base font-semibold text-white mt-1">{receipt.serviceName}</p>
                  </div>
                  <div className="rounded-xl bg-[#0E0E12] border border-white/10 p-4">
                    <p className="text-xs text-neutral-400">تاریخ و ساعت مراجعه</p>
                    <p className="text-base font-semibold text-white mt-1 tabular-nums">
                      {formatJalaliDate(receipt.appointmentDate)} · ساعت {toPersianDigits(receipt.appointmentTime)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  {receiptWhatsappUrl && (
                    <a
                      href={receiptWhatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#C89B3C] px-5 py-3 text-sm font-bold text-[#0B0B0D] hover:bg-[#D8AD50] transition-colors min-h-[46px]"
                    >
                      <MessageCircle className="h-4 w-4" />
                      <span>ارسال مشخصات نوبت در واتساپ</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={resetFormForNewBooking}
                    className="inline-flex items-center justify-center rounded-lg border border-white/15 px-5 py-3 text-sm font-medium text-white hover:border-[#C89B3C]/50 cursor-pointer min-h-[46px]"
                  >
                    ثبت نوبت جدید
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="rounded-2xl border border-white/10 bg-[#17171C] p-6 sm:p-8 space-y-6"
              >
                {errorMsg && (
                  <div
                    role="alert"
                    className="flex items-start gap-3 rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200"
                  >
                    <AlertCircle className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {/* Step 1: Branch & Service */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-neutral-300">
                      ۱. انتخاب شعبه کلینیک
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {activeBranches.map((b) => {
                        const selected = branchId === b.id;
                        return (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => setBranchId(b.id)}
                            className={`rounded-xl border p-3.5 text-right transition-colors cursor-pointer min-h-[52px] ${
                              selected
                                ? 'border-[#C89B3C] bg-[#C89B3C]/15 text-white'
                                : 'border-white/10 bg-[#0E0E12] text-neutral-300 hover:border-white/30'
                            }`}
                          >
                            <p className="text-sm font-bold">{b.name}</p>
                            <p className="text-[11px] text-neutral-400 mt-0.5 truncate">{b.areaLabel}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="booking-service" className="block text-xs font-semibold text-neutral-300">
                      ۲. انتخاب خدمت تخصصی
                    </label>
                    <select
                      id="booking-service"
                      value={serviceId}
                      onChange={(e) => setServiceId(e.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-[#0E0E12] px-4 py-3 text-sm text-white focus:border-[#C89B3C] focus:outline-none min-h-[52px]"
                    >
                      {services.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Step 2: Jalali Date Selector */}
                <div className="space-y-2.5">
                  <label className="block text-xs font-semibold text-neutral-300">
                    ۳. انتخاب تاریخ مراجعه (تقویم شمسی)
                  </label>
                  <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-7 gap-2">
                    {days.map((d) => {
                      const selected = appointmentDate === d.iso;
                      return (
                        <button
                          key={d.iso}
                          type="button"
                          onClick={() => setAppointmentDate(d.iso)}
                          className={`rounded-xl border px-2 py-2.5 text-center transition-colors cursor-pointer min-h-[56px] ${
                            selected
                              ? 'border-[#C89B3C] bg-[#C89B3C] text-[#0B0B0D] font-bold'
                              : 'border-white/10 bg-[#0E0E12] text-neutral-200 hover:border-[#C89B3C]/50'
                          }`}
                        >
                          <span className="block text-[11px] opacity-80">{d.weekday}</span>
                          <span className="block text-xs font-semibold mt-0.5 tabular-nums">{d.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Step 3: Real-time Available Slots */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-neutral-300">
                      ۴. انتخاب ساعت آزاد
                    </label>
                    {loadingSlots && (
                      <span className="inline-flex items-center gap-1.5 text-xs text-[#E2C275]">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        بررسی ظرفیت...
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {settings.bookingSlots.map((slot) => {
                      const isBooked = bookedSlots.includes(slot);
                      const isSelected = appointmentTime === slot;
                      return (
                        <button
                          key={slot}
                          type="button"
                          disabled={isBooked}
                          onClick={() => setAppointmentTime(slot)}
                          className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors tabular-nums min-h-[44px] ${
                            isBooked
                              ? 'border-white/5 bg-[#0B0B0D] text-neutral-600 line-through cursor-not-allowed'
                              : isSelected
                                ? 'border-[#C89B3C] bg-[#C89B3C] text-[#0B0B0D] font-bold cursor-pointer'
                                : 'border-white/15 bg-[#0E0E12] text-white hover:border-[#C89B3C] cursor-pointer'
                          }`}
                        >
                          {toPersianDigits(slot)} {isBooked ? '· تکمیل' : ''}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Step 4: Patient Info */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label htmlFor="patient-name" className="block text-xs font-semibold text-neutral-300">
                      نام و نام خانوادگی *
                    </label>
                    <input
                      id="patient-name"
                      type="text"
                      required
                      maxLength={80}
                      placeholder="مثال: سارا محمدی"
                      value={patientName}
                      onChange={(e) => setPatientName(e.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-[#0E0E12] px-4 py-3 text-sm text-white placeholder:text-neutral-500 focus:border-[#C89B3C] focus:outline-none min-h-[48px]"
                    />
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="patient-phone" className="block text-xs font-semibold text-neutral-300">
                      شماره موبایل *
                    </label>
                    <input
                      id="patient-phone"
                      type="tel"
                      required
                      dir="ltr"
                      maxLength={14}
                      placeholder="09123456789"
                      value={patientPhone}
                      onChange={(e) => setPatientPhone(e.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-[#0E0E12] px-4 py-3 text-sm text-white text-left placeholder:text-neutral-500 focus:border-[#C89B3C] focus:outline-none min-h-[48px] tabular-nums"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label htmlFor="patient-notes" className="block text-xs font-semibold text-neutral-300">
                    توضیحات تکمیلی (اختیاری)
                  </label>
                  <textarea
                    id="patient-notes"
                    rows={2}
                    maxLength={400}
                    placeholder="در صورت داشتن دیابت، حساسیت یا سابقه درمانی، اینجا یادداشت کنید..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#0E0E12] px-4 py-3 text-sm text-white placeholder:text-neutral-500 focus:border-[#C89B3C] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#C89B3C] px-6 py-3.5 text-sm sm:text-base font-bold text-[#0B0B0D] transition-colors hover:bg-[#D8AD50] disabled:opacity-60 cursor-pointer min-h-[50px]"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" />
                      <span>در حال ثبت نوبت...</span>
                    </>
                  ) : (
                    <>
                      <CalendarCheck className="h-5 w-5" />
                      <span>ثبت قطعی نوبت آنلاین</span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
