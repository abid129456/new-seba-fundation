"use client";

import { useEffect, useRef, useState } from "react";

export function AnimatedCounter({ value }: { value: string }) {
  const element = useRef<HTMLElement>(null);
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const match = value.trim().match(/^(\d[\d,]*(?:\.\d+)?)(.*)$/);
    if (!match || typeof IntersectionObserver === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const target = Number(match[1].replaceAll(",", ""));
    const decimals = match[1].split(".")[1]?.length ?? 0;
    const suffix = match[2];
    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const started = performance.now();
      const tick = (now: number) => {
        const progress = Math.min((now - started) / 850, 1);
        const current = target * (1 - (1 - progress) ** 3);
        setDisplay(`${decimals ? current.toFixed(decimals) : Math.floor(current).toLocaleString()}${suffix}`);
        if (progress < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }, { threshold: 0.5 });

    if (element.current) observer.observe(element.current);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value]);

  return <strong ref={element}>{display}</strong>;
}
