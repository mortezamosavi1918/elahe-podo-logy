import { MessageCircle } from 'lucide-react';
import { normalizeWhatsappLink } from '../utils/jalali';

interface FloatingWhatsAppProps {
  whatsappNumber: string;
  onUnconfigured: () => void;
}

export function FloatingWhatsApp({ whatsappNumber, onUnconfigured }: FloatingWhatsAppProps) {
  const href = normalizeWhatsappLink(whatsappNumber);

  if (!href) {
    return (
      <button
        type="button"
        onClick={onUnconfigured}
        aria-label="گفت‌وگو در واتساپ"
        className="fixed bottom-4 left-4 z-30 inline-flex items-center gap-2 rounded-full bg-[#0B0B0D] border border-[#C89B3C] px-4 h-11 text-xs font-semibold text-[#E2C275] shadow-lg hover:bg-[#1A1A20] transition-transform hover:scale-[1.03] cursor-pointer"
      >
        <MessageCircle className="h-4 w-4 shrink-0" />
        <span className="hidden sm:inline">واتساپ کلینیک</span>
      </button>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="ارسال پیام در واتساپ کلینیک"
      className="fixed bottom-4 left-4 z-30 inline-flex items-center gap-2 rounded-full bg-[#0B0B0D] border border-[#C89B3C] px-4 h-11 text-xs font-semibold text-[#E2C275] shadow-lg hover:bg-[#C89B3C] hover:text-[#0B0B0D] transition-all cursor-pointer"
    >
      <MessageCircle className="h-4 w-4 shrink-0" />
      <span className="hidden sm:inline">مشاوره واتساپ</span>
    </a>
  );
}
