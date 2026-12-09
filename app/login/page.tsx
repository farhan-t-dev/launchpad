"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/logo";
import { getSupabase } from "@/lib/supabase";

type Mode = "login" | "signup";
type Feedback = { tone: "error" | "notice"; text: string } | null;

function friendlyAuthError(message: string) {
  const text = message.toLowerCase();

  if (text.includes("invalid login credentials")) {
    return "That email and password don’t match. Try again.";
  }
  if (text.includes("email not confirmed")) {
    return "Confirm your email address first, then sign in.";
  }
  if (text.includes("user already registered")) {
    return "An account with this email already exists. Sign in instead.";
  }
  if (text.includes("password should be at least")) {
    return "Use at least 6 characters for your password.";
  }
  if (text.includes("unable to validate email")) {
    return "Enter a valid email address.";
  }
  return message;
}

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);

  function switchMode(next: Mode) {
    setMode(next);
    setPassword("");
    setFeedback(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    try {
      const supabase = getSupabase();

      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        router.replace("/dashboard");
        router.refresh();
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
      });
      if (error) throw error;

      if (!data.session) {
        setFeedback({
          tone: "notice",
          text: "Check your inbox to confirm your email, then sign in.",
        });
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    } catch (error) {
      setFeedback({
        tone: "error",
        text:
          error instanceof Error
            ? friendlyAuthError(error.message)
            : "Something went wrong. Try again.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-art" aria-label="Launchpad project workspace">
        <div className="auth-art-top"><Logo large /></div>
        <div className="auth-art-copy">
          <h2>Make room<br />for good work.</h2>
          <p>A little clarity goes a long way.</p>
        </div>
        <div aria-hidden="true" className="auth-map">
          <svg viewBox="0 0 620 390" preserveAspectRatio="xMidYMid meet">
            <path d="M25 202C58 133 116 133 171 154c45 17 63 58 111 49 45-8 56-66 104-71 58-7 76 52 123 46 42-5 52-50 88-69v254H25Z" />
            <path className="map-cutout" d="M116 266c19-27 44-37 69-28 17 6 19 25 8 38-16 20-51 20-77-10Zm206-77c21-17 49-20 67-5 14 11 9 28-4 37-24 16-54 4-63-32Zm133 93c18-25 45-32 64-18 16 12 10 31-7 40-22 12-49 1-57-22Z" />
            <path className="map-route" d="M30 204c87-45 117 85 202 37 79-44 110-101 177-39 67 63 112 4 186-40" />
            <circle cx="229" cy="241" r="9" /><circle cx="409" cy="202" r="9" /><circle cx="535" cy="162" r="9" />
          </svg>
          <span className="auth-map-label">YOUR WORK, IN GOOD COMPANY</span>
        </div>
        <span className="auth-art-footer">Launchpad <span>·</span> Client project tracker</span>
      </section>

      <section className="auth-panel">
        <div className="auth-form-wrap">
          <div className="auth-mobile-brand"><Logo /></div>
          <div className="auth-title">
            <h1 className="mt-7 text-[27px] font-semibold leading-tight tracking-[-0.035em] text-ink">
              {mode === "login" ? "Welcome back" : "Create your account"}
            </h1>
            <p className="mt-2 max-w-[300px] text-[13.5px] leading-6 text-muted">
              {mode === "login"
                ? "Sign in to keep your client projects moving."
                : "A quiet home for every project in the studio."}
            </p>
          </div>

          <form className="mt-7 space-y-4" onSubmit={handleSubmit}>
            <div>
              <label
                className="mb-1.5 block text-[12.5px] font-medium text-ink-soft"
                htmlFor="email"
              >
                Email
              </label>
              <input
                autoComplete="email"
                 className="h-11 w-full rounded-[10px] border border-line bg-[#fffcf7] px-3.5 text-[13.5px] text-ink shadow-[inset_0_1px_1px_rgb(42_32_27/0.03)] outline-none transition placeholder:text-[#68776a] focus:border-wine/40 focus:ring-4 focus:ring-wine/[0.07]"
                id="email"
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@studio.com"
                required
                type="email"
                value={email}
              />
            </div>

            <div>
              <label
                className="mb-1.5 block text-[12.5px] font-medium text-ink-soft"
                htmlFor="password"
              >
                Password
              </label>
              <div className="relative">
                <input
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                   className="h-11 w-full rounded-[10px] border border-line bg-[#fffcf7] px-3.5 pr-11 text-[13.5px] text-ink shadow-[inset_0_1px_1px_rgb(42_32_27/0.03)] outline-none transition placeholder:text-[#68776a] focus:border-wine/40 focus:ring-4 focus:ring-wine/[0.07]"
                  id="password"
                  minLength={6}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder={
                    mode === "login" ? "Your password" : "At least 6 characters"
                  }
                  required
                  type={showPassword ? "text" : "password"}
                  value={password}
                />
                <button
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-md text-muted transition hover:text-ink focus-visible:ring-2 focus-visible:ring-wine/25"
                  onClick={() => setShowPassword((value) => !value)}
                  type="button"
                >
                  {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                </button>
              </div>
            </div>

            {feedback ? (
              <p
                className={`rounded-[9px] border px-3 py-2.5 text-[12.5px] leading-5 ${
                  feedback.tone === "error"
                    ? "border-danger/25 bg-[#f9ece9] text-[#8c322d]"
                    : "border-sage/25 bg-sage-soft text-sage"
                }`}
                role={feedback.tone === "error" ? "alert" : "status"}
              >
                {feedback.text}
              </p>
            ) : null}

            <button
              className="flex h-11 w-full items-center justify-center gap-2 rounded-[10px] bg-wine text-[13px] font-medium text-cream shadow-[inset_0_1px_0_rgb(255_255_255/0.16),0_10px_24px_-14px_rgb(127_1_31/0.9)] transition hover:bg-wine-deep active:translate-y-px disabled:pointer-events-none disabled:opacity-70"
              disabled={submitting}
              type="submit"
            >
              {submitting ? <Spinner /> : null}
              {submitting
                ? mode === "login"
                  ? "Signing in…"
                  : "Creating account…"
                : mode === "login"
                  ? "Sign in"
                  : "Create account"}
            </button>
          </form>

          <div className="mt-7 border-t border-line/80 pt-5 text-center text-[12.5px] text-muted">
            {mode === "login" ? "New to Launchpad?" : "Already have an account?"}{" "}
            <button
              className="font-medium text-wine underline decoration-wine/30 underline-offset-4 transition hover:decoration-wine"
              onClick={() => switchMode(mode === "login" ? "signup" : "login")}
              type="button"
            >
              {mode === "login" ? "Create an account" : "Sign in"}
            </button>
          </div>
          <p className="auth-footnote">A calmer way to keep client work moving.</p>
        </div>
      </section>
    </main>
  );
}

function Spinner() {
  return (
    <svg
      aria-hidden="true"
      className="size-3.5 animate-spin"
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeWidth="3"
      />
      <path
        className="opacity-90"
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="3"
      />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      viewBox="0 0 24 24"
    >
      <path
        d="M2.5 12S6 5.75 12 5.75 21.5 12 21.5 12 18 18.25 12 18.25 2.5 12 2.5 12Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      viewBox="0 0 24 24"
    >
      <path
        d="M3 3l18 18M10.6 6.1A9.7 9.7 0 0 1 12 6c6 0 9.5 6 9.5 6a16.6 16.6 0 0 1-3 3.7M6.1 6.9A16.5 16.5 0 0 0 2.5 12S6 18 12 18c1.5 0 2.9-.4 4.1-1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
