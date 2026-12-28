import { MessageCircle } from "lucide-react";

interface AnnouncementBarProps {
  whatsappUrl: string;
}

export function AnnouncementBar({ whatsappUrl }: AnnouncementBarProps) {
  return (
    <div
      className="w-full bg-[#FFEB00] text-[#1A1A1A] border-b border-yellow-400/70"
      role="region"
      aria-label="Contact announcement"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-3 gap-y-2 px-4 py-2 text-sm font-bold sm:text-base">
        <span className="tracking-tight">Contact Us:</span>
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-md border-2 border-[#1A1A1A] bg-transparent px-3.5 py-1 text-sm font-bold text-[#1A1A1A] transition-colors hover:bg-[#1A1A1A] hover:text-[#FFEB00] active:scale-95"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          <span>Whatsapp Admin</span>
        </a>
      </div>
    </div>
  );
}
