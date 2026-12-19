"use client";

import { useEffect } from "react";
import { Check, X } from "lucide-react";

export function Toast({ message, tone = "success", onClose }: { message: string; tone?: "success" | "error"; onClose: () => void }) {
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(onClose, 5000);
    return () => window.clearTimeout(timer);
  }, [message, onClose]);
  if (!message) return null;
  return <div className={`toast toast-${tone}`} role={tone === "error" ? "alert" : "status"}><span className="toast-icon">{tone === "error" ? <X size={15} /> : <Check size={15} />}</span><span>{message}</span><button type="button" aria-label="Dismiss notification" onClick={onClose}><X size={15} /></button></div>;
}
