"use client";

import { useState } from "react";
import { QrCode } from "lucide-react";
import { ShareQrModal } from "./ShareQrModal";

interface ShareGameButtonProps {
  gameId: string;
  gameTitle: string;
  className?: string;
}

export function ShareGameButton({
  gameId,
  gameTitle,
  className,
}: ShareGameButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          className ||
          "inline-flex min-h-[56px] shrink-0 items-center justify-center gap-2 rounded-full border-2 border-slate-200 bg-white px-6 py-3 text-base font-extrabold text-slate-800 transition-colors hover:border-sky-300 hover:bg-sky-50"
        }
      >
        <QrCode className="h-5 w-5 text-sky-600" />
        Share / QR
      </button>
      <ShareQrModal
        open={open}
        onClose={() => setOpen(false)}
        gameId={gameId}
        gameTitle={gameTitle}
      />
    </>
  );
}
