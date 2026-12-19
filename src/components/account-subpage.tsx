"use client";
import {LanguageSwitcher,useLanguage} from "@/i18n/language";
export function AccountSubpage({title,children}:{title:"donationHistory"|"volunteerApplications";children:React.ReactNode}){const {t}=useLanguage();return <main className="ngo-admin"><header className="account-header-actions"><div><p className="eyebrow">{t("yourAccount")}</p><h1>{t(title)}</h1></div><LanguageSwitcher/></header>{children}</main>}
