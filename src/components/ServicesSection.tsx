import { CalendarPlus, Clock } from 'lucide-react';
import type { ServiceItem } from '../types/clinic';
import { toPersianDigits } from '../utils/jalali';

interface ServicesSectionProps {
  services: ServiceItem[];
  onSelectServiceForBooking: (serviceId: string) => void;
}

export function ServicesSection({ services, onSelectServiceForBooking }: ServicesSectionProps) {
  return (
    <section id="services" className="py-16 lg:py-24 bg-[#FAF9F6] text-[#111114] border-b border-black/10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-10 border-b border-black/10">
          <div className="space-y-3 max-w-2xl">
            <p className="text-xs font-semibold text-[#9E7622]">خدمات تخصصی کلینیکی</p>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[#111114] text-balance">
              پودولوژی علمی برای درمان ریشه‌ای مشکلات پا و ناخن
            </h2>
          </div>
          <p className="text-sm text-neutral-600 max-w-md leading-relaxed">
            تمامی خدمات با ارزیابی تخصصی و استفاده از ابزارهای کاملاً استریل انجام می‌شوند. تعرفه نهایی خدمات توسط کلینیک در پنل مدیریت به‌روزرسانی می‌شود.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {services.map((service, idx) => {
            const numberLabel = toPersianDigits(String(idx + 1).padStart(2, '0'));
            return (
              <article
                key={service.id}
                className="flex flex-col justify-between rounded-2xl border border-black/10 bg-white p-6 transition-colors hover:border-[#C89B3C]"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-4 border-b border-black/5 pb-3">
                    <span className="text-xs text-neutral-500 font-medium">
                      {service.category}
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="h-3.5 w-3.5 text-[#9E7622]" />
                        {toPersianDigits(service.durationMinutes)} دقیقه
                      </span>
                    </span>
                    <span className="font-latin-serif text-xl font-bold text-[#9E7622] tabular-nums">
                      {numberLabel}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-[#111114] leading-snug">
                    {service.title}
                  </h3>

                  <p className="text-sm text-neutral-600 leading-relaxed">
                    {service.description}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-black/5 flex items-center justify-between gap-3">
                  <div className="text-xs text-neutral-600">
                    <span className="block text-[11px] text-neutral-400">تعرفه خدمت</span>
                    <span className="font-semibold text-[#111114]">{service.priceText}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectServiceForBooking(service.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B0B0D] px-4 py-2 text-xs font-semibold text-[#E2C275] transition-colors hover:bg-[#1E1E24] cursor-pointer whitespace-nowrap shrink-0 min-h-[40px]"
                  >
                    <CalendarPlus className="h-4 w-4 shrink-0" />
                    <span>رزرو نوبت</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
