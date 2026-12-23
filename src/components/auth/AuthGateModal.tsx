"use client";

import { useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { LockKeyhole, X } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { useAuthGate } from "@/components/auth/AuthGateProvider";
import { useLanguage } from "@/i18n/useLanguage";

type Mode = "signin" | "signup";

export default function AuthGateModal() {
  const { modalOpen, reason, closeAuthGate } = useAuthGate();
  const { t } = useLanguage();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const reasonText = reason === "checkout" ? t("authGateCheckout")
    : reason === "enquiry" ? t("authGateEnquiry")
      : reason === "tracking" ? t("authGateTracking") : t("authGateBody");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setNotice("");
    if (!email.trim() || password.length < 8) {
      setError(t("authGateInvalid"));
      return;
    }
    setBusy(true);
    try {
      const supabase = getSupabaseBrowserClient();
      if (mode === "signin") {
        const { error: authError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (authError) throw authError;
        closeAuthGate();
      } else {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (authError) throw authError;
        if (data.session) closeAuthGate();
        else {
          setMode("signin");
          setNotice(t("authGateEmailSent"));
        }
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("authCouldNotComplete"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AnimatePresence>
      {modalOpen && (
        <motion.div
          className="fixed inset-0 z-[120] grid place-items-center bg-slate-950/70 p-4 backdrop-blur-[8px]"
          role="presentation"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(event) => { if (event.target === event.currentTarget) closeAuthGate(); }}
        >
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-gate-title"
            data-testid="auth-gate-modal"
            className="relative w-full max-w-md overflow-hidden rounded-[28px] border border-white/20 bg-slate-950/80 p-6 shadow-[0_28px_100px_rgba(0,0,0,.55)] backdrop-blur-2xl sm:p-8"
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 260, damping: 24 }}
          >
            <button type="button" onClick={closeAuthGate} aria-label={t("close")} className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full border border-white/10 bg-white/[0.05] text-white/75">
              <X size={17} aria-hidden="true" />
            </button>
            <div className="grid h-12 w-12 place-items-center rounded-2xl border border-cyan-100/25 bg-cyan-200/10 text-cyan-100">
              <LockKeyhole size={21} aria-hidden="true" />
            </div>
            <h2 id="auth-gate-title" className="mt-5 pr-8 text-xl font-black text-white">{t("authGateTitle")}</h2>
            <p className="mt-2 text-sm leading-6 text-white/75">{reasonText}</p>

            <div className="mt-5 grid grid-cols-2 rounded-xl border border-white/10 bg-black/20 p-1">
              <button type="button" onClick={() => { setMode("signin"); setError(""); setNotice(""); }} aria-pressed={mode === "signin"} className={`min-h-10 rounded-lg text-xs font-bold transition-colors ${mode === "signin" ? "bg-white/15 text-white" : "text-white/60"}`}>{t("signIn")}</button>
              <button type="button" onClick={() => { setMode("signup"); setError(""); setNotice(""); }} aria-pressed={mode === "signup"} className={`min-h-10 rounded-lg text-xs font-bold transition-colors ${mode === "signup" ? "bg-white/15 text-white" : "text-white/60"}`}>{t("signUp")}</button>
            </div>

            <form onSubmit={submit} className="mt-5 space-y-4">
              <label className="block text-xs font-semibold text-white/80">
                {t("emailLabel")}
                <input type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-2 min-h-12 w-full rounded-xl border border-white/15 bg-white/[0.06] px-4 text-sm text-white outline-none focus:border-cyan-100/60" />
              </label>
              <label className="block text-xs font-semibold text-white/80">
                {t("passwordLabel")}
                <input type="password" required minLength={8} autoComplete={mode === "signin" ? "current-password" : "new-password"} value={password} onChange={(event) => setPassword(event.target.value)} className="mt-2 min-h-12 w-full rounded-xl border border-white/15 bg-white/[0.06] px-4 text-sm text-white outline-none focus:border-cyan-100/60" />
              </label>
              {error && <p role="alert" className="rounded-lg border border-rose-200/20 bg-rose-200/[0.07] p-3 text-xs text-rose-100">{error}</p>}
              {notice && <p role="status" className="rounded-lg border border-cyan-100/20 bg-cyan-100/[0.07] p-3 text-xs text-cyan-50">{notice}</p>}
              <button type="submit" disabled={busy} className="min-h-12 w-full rounded-xl border border-cyan-100/35 bg-gradient-to-r from-cyan-200/20 to-violet-200/20 px-4 text-sm font-extrabold text-white shadow-lg transition hover:border-cyan-100/60 disabled:opacity-60">
                {busy ? t("authGateSubmitting") : mode === "signin" ? t("signIn") : t("createAccount")}
              </button>
            </form>
            <p className="mt-4 text-center text-[11px] leading-5 text-white/55">{t("authPrivacyNote")}</p>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
