"use client";

import { useEffect, useRef, useState } from "react";

import { MIN_TEMP, splitTemp } from "@/lib/heating/limits";

const ease = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * Laat een getal naar de nieuwe waarde optellen. De eerste keer vanaf 12 °C (net als een
 * thermostaat die opstart); daarna alleen bij wijzigingen die niet van jezelf komen.
 */
export function useCountUp(value: number, instant: boolean, firstFrom = MIN_TEMP): number {
  const [shown, setShown] = useState(firstFrom);
  const from = useRef(firstFrom);
  const frame = useRef<number | null>(null);
  const first = useRef(true);

  useEffect(() => {
    if (frame.current) cancelAnimationFrame(frame.current);
    const reduce = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    if ((instant && !first.current) || reduce) {
      from.current = value;
      frame.current = requestAnimationFrame(() => setShown(value));
      return;
    }
    const start = performance.now();
    const begin = from.current;
    const duration = first.current ? 900 : 450;
    first.current = false;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const v = begin + (value - begin) * ease(t);
      from.current = v;
      setShown(v);
      if (t < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
    return () => {
      if (frame.current) cancelAnimationFrame(frame.current);
    };
  }, [value, instant]);

  return shown;
}

/** Groot getal met kleine decimaal: 20,5°. */
export function BigTemp({ value, instant }: { value: number; instant: boolean }) {
  const shown = useCountUp(value, instant);
  // Tijdens het optellen in stapjes van 0,1 tonen, zodat het rustig oogt.
  const [whole, dec] = splitTemp(Math.round(shown * 10) / 10);
  return (
    <span className="flex items-start leading-none" aria-hidden="true">
      <span className="text-[88px] font-light tracking-[-0.04em]">{whole}</span>
      <span className="mt-[14px] text-[30px] font-normal tracking-tight">
        {dec}
        <span className="text-muted">°</span>
      </span>
    </span>
  );
}
