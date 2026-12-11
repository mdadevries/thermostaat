"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";

import { clampTemp, formatTemp, MAX_TEMP, MIN_TEMP, STEP } from "@/lib/heating/limits";

// Ring van 270°, net als de knop van de Round: links-onder koud, rechts-onder warm.
const SIZE = 320;
const C = SIZE / 2;
const R = 134;
const START = 135; // graden, 0 = rechts, met de klok mee
const SWEEP = 270;

function angleFor(v: number): number {
  return START + ((v - MIN_TEMP) / (MAX_TEMP - MIN_TEMP)) * SWEEP;
}

function point(angleDeg: number, r = R): [number, number] {
  const a = (angleDeg * Math.PI) / 180;
  return [C + r * Math.cos(a), C + r * Math.sin(a)];
}

function arc(from: number, to: number, r = R): string {
  const [x1, y1] = point(from, r);
  const [x2, y2] = point(to, r);
  const large = to - from > 180 ? 1 : 0;
  return `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2}`;
}

/** Positie van de vinger → temperatuur. In het gat onderaan kiezen we het dichtstbijzijnde uiteinde. */
export function valueFromAngle(deg: number): number {
  const rel = (((deg - START) % 360) + 360) % 360;
  if (rel > SWEEP) return rel > SWEEP + (360 - SWEEP) / 2 ? MIN_TEMP : MAX_TEMP;
  return clampTemp(MIN_TEMP + (rel / SWEEP) * (MAX_TEMP - MIN_TEMP));
}

type Props = {
  value: number;
  current: number;
  disabled?: boolean;
  onPreview: (v: number) => void;
  onCommit: (v: number) => void;
  children: ReactNode;
};

export function Dial({ value, current, disabled, onPreview, onCommit, children }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [dragging, setDragging] = useState(false);
  const last = useRef(value);

  const fromEvent = (e: PointerEvent): { v: number; dist: number } | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const box = svg.getBoundingClientRect();
    const scale = SIZE / box.width;
    const x = (e.clientX - box.left) * scale - C;
    const y = (e.clientY - box.top) * scale - C;
    return { v: valueFromAngle((Math.atan2(y, x) * 180) / Math.PI), dist: Math.hypot(x, y) };
  };

  const onDown = (e: PointerEvent<SVGSVGElement>) => {
    if (disabled) return;
    const hit = fromEvent(e);
    // Alleen reageren op de ring zelf, niet op het midden.
    if (!hit || hit.dist < R - 48 || hit.dist > R + 34) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    last.current = hit.v;
    onPreview(hit.v);
  };

  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    if (!dragging) return;
    const hit = fromEvent(e);
    if (!hit) return;
    // Niet in één keer van 23 naar 12 springen via het gat onderaan.
    if (Math.abs(hit.v - last.current) > (MAX_TEMP - MIN_TEMP) / 2) return;
    if (hit.v !== last.current) {
      last.current = hit.v;
      onPreview(hit.v);
    }
  };

  const onUp = () => {
    if (!dragging) return;
    setDragging(false);
    onCommit(last.current);
  };

  const onKey = (e: KeyboardEvent) => {
    if (disabled) return;
    const steps: Record<string, number> = { ArrowUp: STEP, ArrowRight: STEP, ArrowDown: -STEP, ArrowLeft: -STEP, PageUp: 1, PageDown: -1 };
    let next: number | null = null;
    if (e.key in steps) next = value + steps[e.key];
    if (e.key === "Home") next = MIN_TEMP;
    if (e.key === "End") next = MAX_TEMP;
    if (next == null) return;
    e.preventDefault();
    onCommit(clampTemp(next));
  };

  const end = angleFor(value);
  const [kx, ky] = point(end);
  const [cx, cy] = point(angleFor(Math.min(MAX_TEMP, Math.max(MIN_TEMP, current))));
  const ticks = Array.from({ length: MAX_TEMP - MIN_TEMP + 1 }, (_, i) => MIN_TEMP + i);

  return (
    <div
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label="Gewenste temperatuur"
      aria-valuemin={MIN_TEMP}
      aria-valuemax={MAX_TEMP}
      aria-valuenow={value}
      aria-valuetext={`${formatTemp(value)} graden`}
      aria-disabled={disabled || undefined}
      onKeyDown={onKey}
      className="relative mx-auto aspect-square w-[min(84vw,340px,48dvh)] min-w-[260px] rounded-full"
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="absolute inset-0 h-full w-full touch-none select-none"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="ring" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" style={{ stopColor: "var(--tone-hi)", transition: "stop-color 1.2s" }} />
            <stop offset="100%" style={{ stopColor: "var(--tone)", transition: "stop-color 1.2s" }} />
          </linearGradient>
        </defs>

        {/* Streepjes per hele graad, binnen de ring */}
        {ticks.map((t) => {
          const [x1, y1] = point(angleFor(t), R - 24);
          const [x2, y2] = point(angleFor(t), R - (t % 5 === 0 ? 32 : 29));
          return <line key={t} x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--muted)" strokeOpacity={t <= value ? 0.55 : 0.25} strokeWidth={1.5} strokeLinecap="round" />;
        })}

        <path d={arc(START, START + SWEEP)} fill="none" stroke="var(--surface-2)" strokeWidth={14} strokeLinecap="round" />
        {value > MIN_TEMP && <path d={arc(START, end)} fill="none" stroke="url(#ring)" strokeWidth={14} strokeLinecap="round" />}

        {/* Huidige temperatuur: klein puntje op de ring */}
        <circle cx={cx} cy={cy} r={4.5} fill="var(--fg)" stroke="var(--bg)" strokeWidth={2.5} />

        {/* De knop die je verschuift */}
        <g style={{ transform: `scale(${dragging ? 1.12 : 1})`, transformOrigin: `${kx}px ${ky}px`, transition: "transform 150ms" }}>
          <circle cx={kx} cy={ky} r={17} fill="#fff" style={{ filter: "drop-shadow(var(--knob-shadow))" }} />
          <circle cx={kx} cy={ky} r={5} fill="var(--tone)" />
        </g>
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}
