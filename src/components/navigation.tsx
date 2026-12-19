"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Menu, X } from "lucide-react";
import {LanguageSwitcher,useLanguage} from "@/i18n/language";

const links = [
  ["story", "/about"],
  ["programs", "/programs"],
  ["events", "/events"],
  ["gallery", "/gallery"],
  ["volunteer", "/volunteer"],
  ["notices", "/notices"],
];

export function Navigation() {
  const [open, setOpen] = useState(false);
  const [homeSection, setHomeSection] = useState<string | null>(null);
  const pathname = usePathname();
  const {t}=useLanguage();

  useEffect(() => {
    if (pathname !== "/") {
      setHomeSection(null);
      return;
    }

    const sectionIds = ["about", "programs"];
    const updateActiveSection = () => {
      const marker = window.innerHeight * 0.32;
      const current = sectionIds.find((id) => {
        const section = document.getElementById(id);
        if (!section) return false;
        const bounds = section.getBoundingClientRect();
        return bounds.top <= marker && bounds.bottom > marker;
      }) ?? null;
      setHomeSection(current);
    };

    updateActiveSection();
    window.addEventListener("scroll", updateActiveSection, { passive: true });
    window.addEventListener("resize", updateActiveSection);
    window.addEventListener("hashchange", updateActiveSection);
    return () => {
      window.removeEventListener("scroll", updateActiveSection);
      window.removeEventListener("resize", updateActiveSection);
      window.removeEventListener("hashchange", updateActiveSection);
    };
  }, [pathname]);

  function currentState(href: string): { active: boolean; current?: "page" | "location" } {
    if (pathname === href || pathname.startsWith(`${href}/`)) return { active: true, current: "page" };
    const homeSectionHref = homeSection === "about" ? "/about" : homeSection === "programs" ? "/programs" : null;
    if (pathname === "/" && homeSectionHref === href) return { active: true, current: "location" };
    return { active: false };
  }

  return <>
    <nav className="desktop-nav" aria-label={t("story")}>{links.map(([key, href]) => { const state=currentState(href); return <a key={href} href={href} className={state.active?"is-active":undefined} aria-current={state.current}>{t(key)}</a>; })}<a href="/login" className={currentState("/login").active?"is-active":undefined} aria-current={currentState("/login").current}>{t("signIn")}</a><LanguageSwitcher/></nav>
    <a className="button button-dark nav-cta" href="/donate">{t("makeDifference")} <ArrowUpRight size={15} /></a>
    <button className="menu-button" aria-label={open ? t("closeMenu") : t("openMenu")} aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
    {open && <nav id="mobile-nav" className="mobile-nav" aria-label={t("story")}>{links.map(([key, href]) => { const state=currentState(href); return <a key={href} href={href} className={state.active?"is-active":undefined} aria-current={state.current} onClick={() => setOpen(false)}>{t(key)}<ArrowUpRight size={15} /></a>; })}<a className={`mobile-account${currentState("/login").active?" is-active":""}`} href="/login" aria-current={currentState("/login").current} onClick={() => setOpen(false)}>{t("signIn")} <ArrowUpRight size={15} /></a><a className="mobile-donate" href="/donate" onClick={() => setOpen(false)}>{t("makeDifference")} <ArrowUpRight size={15} /></a><LanguageSwitcher/></nav>}
  </>;
}
