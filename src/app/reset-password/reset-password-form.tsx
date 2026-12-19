"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { ArrowLeft, ArrowRight, Heart } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { PasswordInput } from "@/components/password-input";
import { Toast } from "@/components/toast";

export function ResetPasswordForm({ token }: { token: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [toast, setToast] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setMessage("");
    const form = new FormData(event.currentTarget);
    const newPassword = String(form.get("newPassword") ?? "");
    if (newPassword !== String(form.get("confirmPassword") ?? "")) {
      setError("The passwords do not match."); setToast("The passwords do not match."); return;
    }
    setBusy(true);
    try {
      const result = await api<{ message: string }>("/api/auth/reset-password", { method: "POST", body: JSON.stringify({ token, newPassword }) });
      setMessage(result.message);
    } catch (cause) {
      const text = cause instanceof ApiError ? cause.message : "This reset link could not be used.";
      setError(text); setToast(text);
    } finally { setBusy(false); }
  }

  return <main className="auth-page"><div className="auth-side"><Link className="auth-back" href="/login"><ArrowLeft size={15} /> Back to sign in</Link><div className="auth-side-copy"><span className="auth-heart"><Heart fill="currentColor" size={22} /></span><p className="eyebrow">Secure your account</p><h1>A new key<br />for your <em>Seba space.</em></h1><p>Choose a strong password that you have not used for this account before.</p></div><span className="auth-side-note">SEBA FOUNDATION · PEOPLE FIRST, ALWAYS</span></div><section className="auth-panel"><Link className="auth-wordmark" href="/">seba<span>.</span><small>FOUNDATION</small></Link><div className="auth-form-wrap"><p className="eyebrow"><span className="eyebrow-line" />Password recovery</p><h2>Choose a new password.</h2><p className="auth-subtitle">Use at least 12 characters. Reset links expire after one hour and work once.</p>{token ? <form className="auth-form" onSubmit={submit}><label>New password<PasswordInput name="newPassword" autoComplete="new-password" minLength={12} maxLength={72} required /></label><label>Confirm new password<PasswordInput name="confirmPassword" autoComplete="new-password" minLength={12} maxLength={72} required /></label>{error && <p className="form-error" role="alert">{error}</p>}{message && <p className="form-success" role="status">{message} <Link href="/login">Sign in</Link></p>}<button className="button button-dark auth-submit" disabled={busy || Boolean(message)}>{busy ? "Updating…" : "Reset password"}<ArrowRight size={16} /></button></form> : <p className="form-error" role="alert">This reset link is missing its token. Request a new link to continue.</p>}<p className="auth-switch"><Link href="/forgot-password">Request another reset link</Link></p></div></section><Toast message={toast} tone="error" onClose={() => setToast("")} /></main>;
}
