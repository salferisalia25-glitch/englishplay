"use client";

import { useRef, useState } from "react";
import { Minus, Plus, Check } from "lucide-react";
import { formatTime12h } from "@/lib/game-utils";

interface AnalogClockProps {
  hours: number;
  minutes: number;
  onChange: (next: { hours: number; minutes: number }) => void;
  onSubmit?: () => void;
  accent: "red" | "blue" | "teal";
  disabled?: boolean;
  submitLabel?: string;
}

const ACCENT_STYLES = {
  red: {
    ring: "stroke-red-500",
    hourHand: "stroke-red-700",
    minuteHand: "stroke-rose-500",
    center: "fill-red-600",
    pill: "bg-red-100 text-red-800 border-red-200",
    btn: "bg-red-600 hover:bg-red-700 text-white",
    nudge: "border-red-200 bg-white text-red-800 hover:bg-red-50",
  },
  blue: {
    ring: "stroke-blue-500",
    hourHand: "stroke-blue-800",
    minuteHand: "stroke-sky-500",
    center: "fill-blue-600",
    pill: "bg-blue-100 text-blue-800 border-blue-200",
    btn: "bg-blue-600 hover:bg-blue-700 text-white",
    nudge: "border-blue-200 bg-white text-blue-800 hover:bg-blue-50",
  },
  teal: {
    ring: "stroke-teal-500",
    hourHand: "stroke-slate-900",
    minuteHand: "stroke-teal-600",
    center: "fill-teal-600",
    pill: "bg-teal-100 text-teal-800 border-teal-200",
    btn: "bg-teal-600 hover:bg-teal-700 text-white",
    nudge: "border-teal-200 bg-white text-teal-800 hover:bg-teal-50",
  },
};

export function AnalogClock({
  hours,
  minutes,
  onChange,
  onSubmit,
  accent,
  disabled = false,
  submitLabel = "Lock In Time",
}: AnalogClockProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [dragging, setDragging] = useState<"hour" | "minute" | null>(null);
  const style = ACCENT_STYLES[accent];

  const normalizedHour = ((hours % 12) + 12) % 12 || 12;
  const hourAngle = (normalizedHour % 12) * 30 + (minutes / 60) * 30;
  const minuteAngle = minutes * 6;

  const getPointerAngle = (e: React.PointerEvent<SVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return 0;
    const rect = svg.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;
    let deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    if (deg < 0) deg += 360;
    return deg;
  };

  const applyAngle = (hand: "hour" | "minute", deg: number) => {
    if (disabled) return;
    if (hand === "minute") {
      const snappedMin = (Math.round(deg / 30) * 5) % 60;
      onChange({ hours: normalizedHour, minutes: snappedMin });
    } else {
      const rawHour = Math.round(deg / 30) % 12;
      onChange({ hours: rawHour === 0 ? 12 : rawHour, minutes });
    }
  };

  const handlePointerDown = (
    hand: "hour" | "minute",
    e: React.PointerEvent<SVGElement>
  ) => {
    if (disabled) return;
    e.stopPropagation();
    svgRef.current?.setPointerCapture(e.pointerId);
    setDragging(hand);
    applyAngle(hand, getPointerAngle(e));
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragging || disabled) return;
    applyAngle(dragging, getPointerAngle(e));
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragging) return;
    try {
      svgRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore release errors
    }
    setDragging(null);
  };

  const nudgeHour = (delta: number) => {
    if (disabled) return;
    const next = (((normalizedHour - 1 + delta) % 12) + 12) % 12 + 1;
    onChange({ hours: next, minutes });
  };

  const nudgeMinute = (delta: number) => {
    if (disabled) return;
    const total = normalizedHour * 60 + minutes + delta;
    const safeTotal = ((total % 720) + 720) % 720;
    const nextH = Math.floor(safeTotal / 60) || 12;
    const nextM = safeTotal % 60;
    onChange({ hours: nextH, minutes: nextM });
  };

  // Compute coordinates for hand endpoints
  const hourRad = ((hourAngle - 90) * Math.PI) / 180;
  const minRad = ((minuteAngle - 90) * Math.PI) / 180;
  const hourX = 110 + 50 * Math.cos(hourRad);
  const hourY = 110 + 50 * Math.sin(hourRad);
  const minX = 110 + 74 * Math.cos(minRad);
  const minY = 110 + 74 * Math.sin(minRad);

  return (
    <div className="flex flex-col items-center gap-2.5 select-none">
      {/* Digital Readout */}
      <div
        className={`rounded-full border px-4 py-1 font-display text-lg font-bold tracking-wider sm:text-xl ${style.pill}`}
      >
        {formatTime12h(normalizedHour, minutes)}
      </div>

      {/* Interactive SVG Clock */}
      <svg
        ref={svgRef}
        viewBox="0 0 220 220"
        className="h-48 w-48 touch-none sm:h-56 sm:w-56 lg:h-60 lg:w-60"
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        aria-label={`Interactive analog clock currently set to ${formatTime12h(normalizedHour, minutes)}`}
      >
        {/* Outer Ring & Face */}
        <circle
          cx="110"
          cy="110"
          r="99"
          className={`fill-white ${style.ring}`}
          strokeWidth="8"
        />

        {/* Hour Ticks */}
        {Array.from({ length: 12 }).map((_, i) => {
          const angle = ((i * 30 - 90) * Math.PI) / 180;
          const x1 = 110 + 84 * Math.cos(angle);
          const y1 = 110 + 84 * Math.sin(angle);
          const x2 = 110 + 91 * Math.cos(angle);
          const y2 = 110 + 91 * Math.sin(angle);
          const tx = 110 + 69 * Math.cos(angle);
          const ty = 110 + 69 * Math.sin(angle);
          const label = i === 0 ? 12 : i;

          return (
            <g key={i}>
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="#94a3b8"
                strokeWidth={i % 3 === 0 ? "3.5" : "2"}
                strokeLinecap="round"
              />
              <text
                x={tx}
                y={ty}
                textAnchor="middle"
                dominantBaseline="central"
                className="fill-slate-800 text-[15px] font-extrabold pointer-events-none"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {label}
              </text>
            </g>
          );
        })}

        {/* Hour Hand (shorter, thicker) */}
        <line
          x1="110"
          y1="110"
          x2={hourX}
          y2={hourY}
          className={style.hourHand}
          strokeWidth="9"
          strokeLinecap="round"
        />
        {/* Invisible wide touch target for dragging hour hand */}
        <circle
          cx={hourX}
          cy={hourY}
          r="18"
          fill="transparent"
          className={disabled ? "cursor-default" : "cursor-grab active:cursor-grabbing"}
          onPointerDown={(e) => handlePointerDown("hour", e)}
        />
        {/* Visible draggable knob on hour hand */}
        <circle
          cx={hourX}
          cy={hourY}
          r="7"
          className={`${style.center} stroke-white pointer-events-none`}
          strokeWidth="2"
        />

        {/* Minute Hand (longer, sleeker) */}
        <line
          x1="110"
          y1="110"
          x2={minX}
          y2={minY}
          className={style.minuteHand}
          strokeWidth="5.5"
          strokeLinecap="round"
        />
        {/* Invisible wide touch target for dragging minute hand */}
        <circle
          cx={minX}
          cy={minY}
          r="20"
          fill="transparent"
          className={disabled ? "cursor-default" : "cursor-grab active:cursor-grabbing"}
          onPointerDown={(e) => handlePointerDown("minute", e)}
        />
        {/* Visible draggable knob on minute hand */}
        <circle
          cx={minX}
          cy={minY}
          r="8"
          className="fill-amber-400 stroke-white pointer-events-none"
          strokeWidth="2"
        />

        {/* Center Pivot */}
        <circle cx="110" cy="110" r="7" className={style.center} />
        <circle cx="110" cy="110" r="3" fill="white" />
      </svg>

      {/* Smartboard / Keyboard Friendly Nudge Controls */}
      <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs font-bold">
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={disabled}
            onClick={() => nudgeHour(-1)}
            className={`inline-flex h-8 items-center gap-0.5 rounded-lg border px-2 disabled:opacity-40 ${style.nudge}`}
            aria-label="Subtract 1 hour"
          >
            <Minus className="h-3 w-3" /> 1h
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => nudgeHour(1)}
            className={`inline-flex h-8 items-center gap-0.5 rounded-lg border px-2 disabled:opacity-40 ${style.nudge}`}
            aria-label="Add 1 hour"
          >
            <Plus className="h-3 w-3" /> 1h
          </button>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={disabled}
            onClick={() => nudgeMinute(-15)}
            className={`inline-flex h-8 items-center gap-0.5 rounded-lg border px-2 disabled:opacity-40 ${style.nudge}`}
            aria-label="Subtract 15 minutes"
          >
            <Minus className="h-3 w-3" /> 15m
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => nudgeMinute(15)}
            className={`inline-flex h-8 items-center gap-0.5 rounded-lg border px-2 disabled:opacity-40 ${style.nudge}`}
            aria-label="Add 15 minutes"
          >
            <Plus className="h-3 w-3" /> 15m
          </button>
        </div>
      </div>

      {onSubmit && (
        <button
          type="button"
          disabled={disabled}
          onClick={onSubmit}
          className={`mt-1 inline-flex min-h-[44px] w-full max-w-[220px] items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-extrabold shadow-md transition-transform active:scale-95 disabled:opacity-40 ${style.btn}`}
        >
          <Check className="h-4 w-4" />
          {submitLabel}
        </button>
      )}
    </div>
  );
}
