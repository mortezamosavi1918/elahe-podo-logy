import { useState, useEffect } from 'react';
import { ZoomIn, X, CheckCircle2, ImageOff, Columns2 } from 'lucide-react';
import { GALLERY_CATEGORIES, type GalleryCategory, type GalleryItem } from '../types/clinic';

interface GallerySectionProps {
  items: GalleryItem[];
}

function BeforeAfterComparison({
  beforeUrl,
  afterUrl,
  title,
  tall = false,
}: {
  beforeUrl: string;
  afterUrl: string;
  title: string;
  tall?: boolean;
}) {
  const [position, setPosition] = useState(50);

  return (
    <div className={`relative w-full overflow-hidden select-none bg-[#111114] ${tall ? 'h-[60vh] max-h-[560px]' : 'aspect-[4/3]'}`}>
      <img
        src={afterUrl}
        alt={`بعد از درمان - ${title}`}
        loading="lazy"
        referrerPolicy="no-referrer"
        className="absolute inset-0 h-full w-full object-cover"
      />

      <div
        className="absolute inset-0 overflow-hidden"
        style={{ clipPath: `inset(0 0 0 ${100 - position}%)` }}
      >
        <img
          src={beforeUrl}
          alt={`قبل از درمان - ${title}`}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
      </div>

      {/* Divider line */}
      <div
        className="absolute inset-y-0 w-0.5 bg-[#D4AF37] shadow-[0_0_8px_rgba(0,0,0,0.8)] pointer-events-none"
        style={{ left: `${position}%` }}
      >
        <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-[#0B0B0D] border border-[#D4AF37] text-[#E2C275]">
          <Columns2 className="h-4 w-4" />
        </div>
      </div>

      {/* Subtle corner labels */}
      <span className="absolute top-3 right-3 rounded bg-black/75 px-2.5 py-1 text-[11px] font-medium text-white pointer-events-none">
        قبل درمان
      </span>
      <span className="absolute top-3 left-3 rounded bg-[#C89B3C] px-2.5 py-1 text-[11px] font-semibold text-[#0B0B0D] pointer-events-none">
        بعد درمان
      </span>

      <input
        type="range"
        min={5}
        max={95}
        value={position}
        aria-label="اسلایدر مقایسه قبل و بعد درمان"
        onChange={(e) => setPosition(Number(e.target.value))}
        onClick={(e) => e.stopPropagation()}
        className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
      />
    </div>
  );
}

export function GallerySection({ items }: GallerySectionProps) {
  const [activeCategory, setActiveCategory] = useState<GalleryCategory | 'all'>('all');
  const [selectedItem, setSelectedItem] = useState<GalleryItem | null>(null);
  const [brokenUrls, setBrokenUrls] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedItem(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const filteredItems =
    activeCategory === 'all' ? items : items.filter((item) => item.category === activeCategory);

  const getCategoryLabel = (cat: GalleryCategory) =>
    GALLERY_CATEGORIES.find((c) => c.id === cat)?.label || 'نمونه‌کار';

  return (
    <section id="gallery" className="py-16 lg:py-24 bg-[#0B0B0D] text-white border-b border-[#C89B3C]/20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-white/10">
          <div className="space-y-3 max-w-2xl">
            <p className="text-xs font-semibold text-[#E2C275]">گالری نمونه‌کارها و فضای کلینیک</p>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white text-balance">
              نتایج درمانی ثبت‌شده با رضایت مراجعین
            </h2>
          </div>
          <p className="text-sm text-neutral-400 max-w-md leading-relaxed">
            برای بزرگ‌نمایی تصاویر روی هر کارت کلیک کنید. در نمونه‌کارهای قبل و بعد می‌توانید با کشیدن نوار میانی، روند بهبودی را مقایسه کنید.
          </p>
        </div>

        {/* Category Filter Tabs */}
        <div className="mt-8 flex items-center gap-2 overflow-x-auto pb-2">
          {GALLERY_CATEGORIES.map((cat) => {
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`rounded-lg px-4 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
                  active
                    ? 'bg-[#C89B3C] text-[#0B0B0D] font-semibold'
                    : 'bg-[#15151A] text-neutral-300 border border-white/10 hover:border-[#C89B3C]/40 hover:text-white'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {filteredItems.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-white/10 bg-[#141418] p-10 text-center">
            <p className="text-sm text-neutral-300">
              هنوز نمونه‌کاری در این دسته‌بندی ثبت نشده است. تصاویر جدید از پنل مدیریت قابل بارگذاری هستند.
            </p>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredItems.map((item) => {
              const isBeforeAfter = Boolean(item.beforeImageUrl && item.afterImageUrl);
              const imageSrc = item.singleImageUrl || item.afterImageUrl || item.beforeImageUrl;
              const isBroken = brokenUrls[imageSrc];

              return (
                <article
                  key={item.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#141418] transition-colors hover:border-[#C89B3C]/50"
                >
                  <div className="relative">
                    {isBeforeAfter ? (
                      <BeforeAfterComparison
                        beforeUrl={item.beforeImageUrl}
                        afterUrl={item.afterImageUrl}
                        title={item.title}
                      />
                    ) : isBroken ? (
                      <div className="aspect-[4/3] flex flex-col items-center justify-center gap-2 bg-[#1A1A20] text-neutral-400 p-6 text-center">
                        <ImageOff className="h-8 w-8 text-[#C89B3C]" />
                        <span className="text-xs">{item.title}</span>
                      </div>
                    ) : (
                      <div className="aspect-[4/3] overflow-hidden bg-[#1A1A20]">
                        <img
                          src={imageSrc}
                          alt={item.title}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenUrls((prev) => ({ ...prev, [imageSrc]: true }))
                          }
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => setSelectedItem(item)}
                      aria-label={`بزرگ‌نمایی ${item.title}`}
                      className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-lg bg-black/80 border border-white/20 px-3 py-1.5 text-xs font-medium text-white hover:border-[#C89B3C] hover:text-[#E2C275] cursor-pointer min-h-[36px]"
                    >
                      <ZoomIn className="h-3.5 w-3.5" />
                      <span>بزرگ‌نمایی</span>
                    </button>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-5 space-y-3">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-400">
                        <span className="text-[#E2C275]">{getCategoryLabel(item.category)}</span>
                        {item.consentConfirmed && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 text-emerald-400">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              با رضایت مراجعه‌کننده
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="text-base font-bold text-white leading-snug">
                        {item.title}
                      </h3>
                      {item.description && (
                        <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed">
                          {item.description}
                        </p>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Lightbox Zoom Modal */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={selectedItem.title}
          onClick={() => setSelectedItem(null)}
        >
          <div
            className="relative w-full max-w-4xl overflow-hidden rounded-2xl border border-[#C89B3C]/30 bg-[#121216] text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div>
                <p className="text-xs text-[#E2C275]">{getCategoryLabel(selectedItem.category)}</p>
                <h3 className="text-base sm:text-lg font-bold text-white mt-0.5">{selectedItem.title}</h3>
              </div>
              <button
                type="button"
                aria-label="بستن پنجره"
                onClick={() => setSelectedItem(null)}
                className="rounded-lg border border-white/15 p-2 text-neutral-300 hover:text-white min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {selectedItem.beforeImageUrl && selectedItem.afterImageUrl ? (
              <BeforeAfterComparison
                beforeUrl={selectedItem.beforeImageUrl}
                afterUrl={selectedItem.afterImageUrl}
                title={selectedItem.title}
                tall
              />
            ) : (
              <div className="bg-black flex items-center justify-center max-h-[65vh] overflow-hidden">
                <img
                  src={selectedItem.singleImageUrl || selectedItem.afterImageUrl || selectedItem.beforeImageUrl}
                  alt={selectedItem.title}
                  referrerPolicy="no-referrer"
                  className="max-h-[65vh] w-auto object-contain"
                />
              </div>
            )}

            <div className="p-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-neutral-300">{selectedItem.description}</p>
              {selectedItem.consentConfirmed && (
                <span className="inline-flex items-center gap-1.5 text-xs text-emerald-400 shrink-0">
                  <CheckCircle2 className="h-4 w-4" />
                  منتشر شده با رضایت کتبی مراجعه‌کننده
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
