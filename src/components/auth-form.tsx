"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Heart } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { PasswordInput } from "@/components/password-input";
import { Toast } from "@/components/toast";
import {LanguageSwitcher,useLanguage} from "@/i18n/language";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");
  const {t}=useLanguage();
  const registering = mode === "register";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const form = new FormData(event.currentTarget);
    const body = Object.fromEntries(form.entries());
    try {
      const result = await api<{ user: { role: string } }>(`/api/auth/${mode}`, { method: "POST", body: JSON.stringify(body) });
      const destination = !registering && (result.user.role === "ADMIN" || result.user.role === "SUPER_ADMIN")
        ? "/admin"
        : "/profile";
      router.replace(destination);
    } catch (cause) {
      const message = cause instanceof ApiError ? cause.message : "We could not sign you in. Please try again.";
      setError(message);
      setToast(t(message));
    } finally {
      setBusy(false);
    }
  }

  return <main className="auth-page"><div className="auth-side"><LanguageSwitcher/><Link className="auth-back" href="/"><ArrowLeft size={15} /> {t("backHome")}</Link><div className="auth-side-copy"><span className="auth-heart"><Heart fill="currentColor" size={22} /></span><p className="eyebrow">{t("carePlace")}</p><h1>{t("careTitle")}</h1><p>{t("careDescription")}</p></div><span className="auth-side-note">SEBA FOUNDATION · PEOPLE FIRST, ALWAYS</span></div><section className="auth-panel"><div className="auth-panel-head"><Link className="auth-wordmark" href="/">seba<span>.</span><small>FOUNDATION</small></Link><LanguageSwitcher/></div><div className="auth-form-wrap"><p className="eyebrow"><span className="eyebrow-line" />{registering ? t("joinCommunity") : t("welcomeBack")}</p><h2>{registering ? t("makeRoom") : t("goodToSee")}</h2><p className="auth-subtitle">{registering ? t("registerSubtitle") : t("loginSubtitle")}</p><form className="auth-form" onSubmit={submit}>
      {registering && <label>{t("fullName")}<input name="name" autoComplete="name" minLength={2} maxLength={80} required placeholder={t("yourName")} /></label>}
      <label>{t("email")}<input name="email" type="email" autoComplete="email" maxLength={254} required placeholder="you@example.com" /></label>
      <label>{t("password")}<PasswordInput name="password" autoComplete={registering ? "new-password" : "current-password"} minLength={registering ? 12 : 1} maxLength={72} required placeholder={registering ? t("passwordLength") : t("yourPassword")} />{registering && <small>{t("passwordHint")}</small>}</label>
      {error && <p className="form-error" role="alert">{t(error)}</p>}
      <button className="button button-dark auth-submit" type="submit" disabled={busy}>{busy ? t("pleaseWait") : registering ? t("createAccount") : t("signIn")}<ArrowRight size={16} /></button>
    </form>{!registering && <Link className="forgot-link" href="/forgot-password">{t("forgotPassword")}</Link>}<p className="auth-switch">{registering ? t("alreadySeba") : t("newToSeba")} <Link href={registering ? "/login" : "/register"}>{registering ? t("signIn") : t("createAccountLink")}</Link></p><p className="auth-privacy">{t("privateNotice")}</p></div></section><Toast message={toast} onClose={() => setToast("")} /></main>;
}
