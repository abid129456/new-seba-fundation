"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const revealSelector = [
  "main#home > section:not(.hero)",
  "main.ngo-page > section",
  "main.ngo-detail",
  ".ngo-site-footer",
  "main#home > .footer",
  ".program-card",
  ".ngo-card",
  ".public-gallery-card",
  ".foundation-info-card",
  ".stat",
].join(",");

const staggerGroups = new Set([
  ".program-grid > .program-card",
  ".ngo-cards > .ngo-card",
  ".public-gallery-grid > .public-gallery-card",
  ".foundation-info-grid > .foundation-info-card",
  ".stats > .stat",
]);

export function PublicMotion() {
  const pathname = usePathname();

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion || typeof IntersectionObserver === "undefined" || typeof Element.prototype.animate !== "function") return;

    const animated = new WeakSet<Element>();
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const element = entry.target as HTMLElement;
        if (!entry.isIntersecting || animated.has(element)) return;
        animated.add(element);

        let delay = 0;
        for (const selector of staggerGroups) {
          if (!element.matches(selector)) continue;
          delay = Math.min(Array.prototype.indexOf.call(element.parentElement?.children, element) * 75, 300);
          break;
        }

        element.animate(
          [{ opacity: 0, transform: "translate3d(0, 18px, 0)" }, { opacity: 1, transform: "translate3d(0, 0, 0)" }],
          { duration: 620, delay, easing: "cubic-bezier(.2,.7,.2,1)", fill: "none" },
        );
        observer.unobserve(element);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -36px 0px" });

    const observeReveals = () => {
      document.querySelectorAll<HTMLElement>(revealSelector).forEach((element) => {
        if (!animated.has(element)) observer.observe(element);
      });
    };

    observeReveals();
    let frame = 0;
    const mutations = new MutationObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(observeReveals);
    });
    mutations.observe(document.body, { childList: true, subtree: true });

    return () => {
      cancelAnimationFrame(frame);
      mutations.disconnect();
      observer.disconnect();
    };
  }, [pathname]);

  return null;
}
