"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { LockKeyhole, X } from "lucide-react";
import { getSupabaseBrowserClient, setAuthRememberPreference } from "@/lib/supabase";
import { getGoogleOAuthErrorTranslationKey, startGoogleOAuth } from "@/lib/google-oauth";
import { useAuthGate } from "@/components/auth/AuthGateProvider";
import { useLanguage } from "@/i18n/useLanguage";

type Mode = "signin" | "signup";

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="h-[18px] w-[18px]">
      <path fill="#FFC107" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.7c3.9-3.6 6-8.8 6-15Z" />
      <path fill="#FF3D00" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.7-5.1c-1.8 1.2-4 1.9-6.8 1.9-5.2 0-9.6-3.5-11.2-8.1H5.9v5.3A20 20 0 0 0 24 44Z" />
      <path fill="#4CAF50" d="M12.8 27.8a12 12 0 0 1 0-7.6v-5.3H5.9a20 20 0 0 0 0 18.2l6.9-5.3Z" />
      <path fill="#1976D2" d="M24 12.1c3 0 5.7 1 7.8 3.1l5.8-5.8A19.4 19.4 0 0 0 24 4 20 20 0 0 0 5.9 14.9l6.9 5.3C14.4 15.6 18.8 12.1 24 12.1Z" />
    </svg>
  );
}

export default function AuthGateModal() {
  const { modalOpen, reason, closeAuthGate } = useAuthGate();
  const { t } = useLanguage();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const googleAttemptInFlight = useRef(false);

  useEffect(() => {
    const onOAuthError = (event: Event) => {
      const detail = event instanceof CustomEvent ? event.detail as { kind?: string } | undefined : undefined;
      setBusy(false);
      setError(t(getGoogleOAuthErrorTranslationKey(detail?.kind ?? "unknown")));
      googleAttemptInFlight.current = false;
    };
    window.addEventListener("hariram-google-oauth-error", onOAuthError);
    return () => window.removeEventListener("hariram-google-oauth-error", onOAuthError);
  }, [t]);

  const reasonText = reason === "checkout" ? t("authGateCheckout")
    : reason === "enquiry" ? t("authGateEnquiry")
      : reason === "tracking" ? t("authGateTracking") : t("authGateBody");

  const signInWithGoogle = async () => {
    if (googleAttemptInFlight.current || busy) return;
    googleAttemptInFlight.current = true;
    setError("");
    setNotice("");
    setBusy(true);
    try {
      setAuthRememberPreference(true);
      await startGoogleOAuth();
    } catch (cause) {
      setError(t(getGoogleOAuthErrorTranslationKey(cause)));
    } finally {
      googleAttemptInFlight.current = false;
      setBusy(false);
    }
  };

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
          onMouseDown={(event) => { if (!busy && event.target === event.currentTarget) closeAuthGate(); }}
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
            <button type="button" onClick={closeAuthGate} disabled={busy} aria-label={t("close")} className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full border border-white/10 bg-white/[0.05] text-white/75 disabled:cursor-not-allowed disabled:opacity-50">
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

            <button
              type="button"
              data-testid="auth-gate-google"
              onClick={() => void signInWithGoogle()}
              disabled={busy}
              aria-busy={busy}
              className="mt-5 flex min-h-12 w-full items-center justify-center gap-3 rounded-xl border border-white/15 bg-white px-4 text-sm font-extrabold text-slate-900 transition hover:bg-slate-100 disabled:opacity-60"
            >
              <GoogleMark />
              <span>{busy ? t("googleWaiting") : t("continueGoogle")}</span>
            </button>
            <div className="my-4 flex items-center gap-3 text-[10px] font-bold uppercase tracking-widest text-white/40">
              <span className="h-px flex-1 bg-white/10" />
              <span>{t("authOrContinueWithEmail")}</span>
              <span className="h-px flex-1 bg-white/10" />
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
