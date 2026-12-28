"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  X,
  Copy,
  Check,
  Download,
  ExternalLink,
  QrCode,
} from "lucide-react";
import Link from "next/link";

interface ShareQrModalProps {
  open: boolean;
  onClose: () => void;
  gameId: string;
  gameTitle: string;
}

export function ShareQrModal({
  open,
  onClose,
  gameId,
  gameTitle,
}: ShareQrModalProps) {
  const [shareUrl, setShareUrl] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open || !gameId) return;
    const url = `${window.location.origin}/play/${gameId}`;
    setShareUrl(url);
    setCopied(false);

    let active = true;
    QRCode.toDataURL(url, {
      width: 320,
      margin: 2,
      color: {
        dark: "#0f172a",
        light: "#ffffff",
      },
      errorCorrectionLevel: "M",
    })
      .then((dataUrl) => {
        if (active) setQrDataUrl(dataUrl);
      })
      .catch(() => {
        if (active) setQrDataUrl(null);
      });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      active = false;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, gameId, onClose]);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback select
      const input = document.getElementById(
        "share-game-url-input"
      ) as HTMLInputElement | null;
      input?.select();
      document.execCommand("copy");
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const link = document.createElement("a");
    link.href = qrDataUrl;
    const slug = gameTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    link.download = `english-play-${slug || gameId}.png`;
    link.click();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-qr-title"
    >
      <div
        className="fixed inset-0 bg-slate-950/65 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div className="animate-pop-in relative z-10 w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="flex items-center justify-between bg-[#222222] px-5 py-4 text-white">
          <div className="flex items-center gap-2">
            <QrCode className="h-5 w-5 text-[#FFEB00]" />
            <h2
              id="share-qr-title"
              className="font-display text-lg font-bold"
            >
              Share Game &amp; QR Code
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-300 hover:bg-white/10 hover:text-white"
            aria-label="Close share dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-6 text-center">
          <div>
            <p className="font-display text-lg font-bold text-slate-900">
              {gameTitle}
            </p>
            <p className="mt-1 text-xs font-medium text-slate-500">
              Students can scan this QR code or open the link to practice at
              home on any phone, tablet, or laptop.
            </p>
          </div>

          <div className="mx-auto flex h-60 w-60 items-center justify-center rounded-3xl border-2 border-slate-200 bg-white p-3 shadow-inner">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR code for ${gameTitle}`}
                className="h-full w-full rounded-xl"
              />
            ) : (
              <div className="text-xs font-bold text-slate-400">
                Generating QR...
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="share-game-url-input"
              className="sr-only"
            >
              Shareable game URL
            </label>
            <div className="flex items-center gap-2">
              <input
                id="share-game-url-input"
                type="text"
                readOnly
                value={shareUrl}
                className="h-11 flex-1 truncate rounded-xl border-2 border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700"
              />
              <button
                type="button"
                onClick={handleCopy}
                className={`inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl px-4 text-xs font-extrabold transition-colors ${
                  copied
                    ? "bg-emerald-600 text-white"
                    : "bg-sky-600 text-white hover:bg-sky-700"
                }`}
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    Copy
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={!qrDataUrl}
              onClick={handleDownloadQr}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border-2 border-slate-200 bg-white px-4 py-2 text-xs font-extrabold text-slate-800 hover:bg-slate-50 disabled:opacity-40"
            >
              <Download className="h-4 w-4" />
              Save QR PNG
            </button>
            <Link
              href={`/play/${gameId}`}
              onClick={onClose}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-[#FFEB00] px-4 py-2 text-xs font-extrabold text-[#1A1A1A] hover:bg-yellow-300"
            >
              <ExternalLink className="h-4 w-4" />
              Open Game
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
