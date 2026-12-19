"use client";

import { useEffect, useState } from "react";

export function ScrollHeader({ children, className = "navbar" }: { children: React.ReactNode; className?: string }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 8);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return <header className={`${className}${scrolled ? " is-scrolled" : ""}`}>{children}</header>;
}
