"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, LogOut, ShieldCheck, UserRound } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { PasswordInput } from "@/components/password-input";
import { Toast } from "@/components/toast";
import type { AccountUser } from "@/types/auth";
import {LanguageSwitcher,useLanguage} from "@/i18n/language";

export function AccountClient() {
  const {t}=useLanguage();
  const router = useRouter();
  const [user, setUser] = useState<AccountUser | null>(null);
  const [busy, setBusy] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [toast, setToast] = useState("");

  useEffect(() => {
    api<{ user: AccountUser }>("/api/users/me").then(({ user: current }) => setUser(current)).catch(() => router.replace("/login")).finally(() => setBusy(false));
  }, [router]);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    setSaving(true); setError(""); setMessage("");
    const form = new FormData(event.currentTarget);
    try {
      const result = await api<{ user: AccountUser }>("/api/users/me", { method: "PATCH", body: JSON.stringify({ name: form.get("name"), email: form.get("email") }) });
      setUser(result.user); setMessage(t("profileUpdated")); setToast(t("profileUpdated"));
    } catch (cause) { const text = cause instanceof ApiError ? cause.message : "Could not save your profile."; setError(text); setToast(t(text)); }
    finally { setSaving(false); }
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordError(""); setPasswordMessage("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const currentPassword = String(form.get("currentPassword") ?? "");
    const newPassword = String(form.get("newPassword") ?? "");
    const confirmPassword = String(form.get("confirmPassword") ?? "");
    if (newPassword !== confirmPassword) { setPasswordError(t("passwordMismatch")); return; }
    setSaving(true);
    try {
      await api("/api/auth/password", { method: "PATCH", body: JSON.stringify({ currentPassword, newPassword }) });
      formElement.reset();
      setPasswordMessage(t("passwordUpdated"));
      setToast(t("passwordUpdated"));
    } catch (cause) { const text = cause instanceof ApiError ? cause.message : "Could not update your password."; setPasswordError(text); setToast(t(text)); }
    finally { setSaving(false); }
  }

  async function signOut() {
    await api("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    router.replace("/");
  }

  if (busy || !user) return <main className="account-page"><p className="account-loading">{t("loading")}</p></main>;

  return <main className="account-page"><header className="account-header"><Link className="auth-wordmark" href="/">seba<span>.</span><small>FOUNDATION</small></Link><div className="account-header-actions"><LanguageSwitcher/><Link href="/" className="account-home"><ArrowLeft size={15} /> {t("home")}</Link></div></header><div className="account-main"><div className="account-heading"><div className="account-avatar"><UserRound size={24} /></div><div><p className="eyebrow">{t("profileTitle")}</p><h1>{t("goodToSee")}, {user.name.split(" ")[0]}.</h1><p>{t("profileDescription")}</p></div></div><div className="account-grid"><section className="account-card"><div className="account-card-heading"><div><span className="account-card-icon"><UserRound size={17} /></span><h2>{t("personalDetails")}</h2></div><span className="role-chip">{user.role.toLowerCase()}</span></div><form className="auth-form profile-form" onSubmit={saveProfile}><label>{t("fullName")}<input name="name" autoComplete="name" minLength={2} maxLength={80} defaultValue={user.name} required /></label><label>{t("emailAddress")}<input name="email" type="email" autoComplete="email" maxLength={254} defaultValue={user.email} required /></label>{error && <p className="form-error" role="alert">{t(error)}</p>}{message && <p className="form-success" role="status">{message}</p>}<button className="button button-dark" type="submit" disabled={saving}>{saving ? t("saving") : t("saveChanges")}<ArrowRight size={15} /></button></form></section><aside className="account-card account-status"><span className="account-card-icon"><ShieldCheck size={17} /></span><h2>{t("membership")}</h2><p>{t("membershipDescription")}</p><dl><div><dt>{t("accountType")}</dt><dd>{user.role.toLowerCase()}</dd></div><div><dt>{t("accountStatus")}</dt><dd>{user.status.toLowerCase()}</dd></div><div><dt>{t("memberSince")}</dt><dd>{new Date(user.createdAt).toLocaleDateString(undefined, { month: "long", year: "numeric" })}</dd></div></dl>{(user.role === "ADMIN" || user.role === "SUPER_ADMIN") && <Link className="admin-link" href="/admin/users">{t("manageUsers")} <ArrowRight size={15} /></Link>}</aside><section className="account-card"><div className="account-card-heading"><div><span className="account-card-icon"><ShieldCheck size={17} /></span><h2>{t("changePassword")}</h2></div></div><form className="auth-form profile-form" onSubmit={changePassword}><label>{t("currentPassword")}<PasswordInput name="currentPassword" autoComplete="current-password" required /></label><label>{t("newPassword")}<PasswordInput name="newPassword" autoComplete="new-password" minLength={12} maxLength={72} required /><small>{t("passwordLengthHint")}</small></label><label>{t("confirmPassword")}<PasswordInput name="confirmPassword" autoComplete="new-password" minLength={12} maxLength={72} required /></label>{passwordError && <p className="form-error" role="alert">{t(passwordError)}</p>}{passwordMessage && <p className="form-success" role="status">{passwordMessage}</p>}<button className="button button-dark" type="submit" disabled={saving}>{saving ? t("updating") : t("updatePassword")}<ArrowRight size={15} /></button></form></section></div><button className="signout-button" onClick={signOut}><LogOut size={15} /> {t("signOut")}</button></div><footer className="account-footer">? 2026 Seba Foundation ? {t("footerCare")}</footer><Toast message={toast} onClose={() => setToast("")} /></main>;
}
