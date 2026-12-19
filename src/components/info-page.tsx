"use client";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import {LanguageSwitcher,useLanguage} from "@/i18n/language";
import type {PublicBrand} from "@/server/services/public-brand";
import {PublicBrandContacts} from "@/components/public-brand-contacts";

type InfoPageProps = {
  brand:PublicBrand;
  eyebrow: string;
  title: string;
  body: string;
  actionLabel?: string;
  actionHref?: string;
};

export function InfoPage({ brand,eyebrow, title, body, actionLabel = "Back to home", actionHref = "/" }: InfoPageProps) {
  const {t}=useLanguage(),about=eyebrow==="Who we are";
  return <main className="info-page"><header className="info-header"><Link className="auth-wordmark" href="/">{brand.logoUrl?<img src={brand.logoUrl} alt=""/>:null}{brand.foundationName}<small>FOUNDATION</small></Link><div className="account-header-actions"><LanguageSwitcher/><Link className="account-home" href="/"><ArrowLeft size={15} /> {t("home")}</Link></div></header><section className="info-content"><p className="eyebrow"><span className="eyebrow-line" />{about?t("aboutEyebrow"):eyebrow}</p><h1>{about?t("aboutTitle"):title}</h1><p>{about&&brand.missionStatement.trim()?brand.missionStatement:about&&brand.shortDescription.trim()?brand.shortDescription:about?t("aboutDescription"):body}</p><Link className="button button-dark" href={actionHref}>{about?t("discoverWork"):actionLabel}<ArrowRight size={15} /></Link><PublicBrandContacts brand={brand} label={t("contact")}/></section><footer className="account-footer">&#169; 2026 {brand.foundationName} &#183; {t("footerCare")}</footer></main>;
}
