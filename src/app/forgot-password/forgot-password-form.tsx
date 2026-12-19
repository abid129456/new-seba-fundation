"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { ArrowLeft, ArrowRight, Heart } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { Toast } from "@/components/toast";

export function ForgotPasswordForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [toast, setToast] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setMessage(""); setBusy(true);
    const email = String(new FormData(event.currentTarget).get("email") ?? "");
    try {
      const response = await api<{ message: string }>("/api/auth/forgot-password", { method: "POST", body: JSON.stringify({ email }) });
      setMessage(response.message);
    } catch (cause) {
      const text = cause instanceof ApiError ? cause.message : "Could not request a reset link.";
      setError(text); setToast(text);
    } finally { setBusy(false); }
  }

  return <main className="auth-page"><div className="auth-side"><Link className="auth-back" href="/login"><ArrowLeft size={15} /> Back to sign in</Link><div className="auth-side-copy"><span className="auth-heart"><Heart fill="currentColor" size={22} /></span><p className="eyebrow">A fresh start</p><h1>We’ll help you<br /><em>get back in.</em></h1><p>Reset links are private, time-limited, and can only be used once.</p></div><span className="auth-side-note">SEBA FOUNDATION · PEOPLE FIRST, ALWAYS</span></div><section className="auth-panel"><Link className="auth-wordmark" href="/">seba<span>.</span><small>FOUNDATION</small></Link><div className="auth-form-wrap"><p className="eyebrow"><span className="eyebrow-line" />Account recovery</p><h2>Forgot your password?</h2><p className="auth-subtitle">Enter your account email. If an active account exists and email delivery is available, a reset link will arrive shortly.</p><form className="auth-form" onSubmit={submit}><label>Email address<input type="email" name="email" autoComplete="email" maxLength={254} required placeholder="you@example.com" /></label>{error && <p className="form-error" role="alert">{error}</p>}{message && <p className="form-success" role="status">{message}</p>}<button className="button button-dark auth-submit" disabled={busy}>{busy ? "Sending…" : "Send reset link"}<ArrowRight size={16} /></button></form><p className="auth-switch"><Link href="/login">Return to sign in</Link></p></div></section><Toast message={toast} tone="error" onClose={() => setToast("")} /></main>;
}
