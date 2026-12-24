"use client";

import Link from "next/link";
import { useActionState } from "react";
import { AlertCircle, ArrowRight, CheckCircle2, Loader2, Mail, Lock, UserRound } from "lucide-react";

import {
  requestPasswordResetAction,
  resetPasswordAction,
  signInAction,
  signUpAction,
  type AuthState,
} from "@/app/actions";

function Field({
  name,
  label,
  type = "text",
  placeholder,
  icon,
  defaultValue,
  autoComplete,
  required = true,
}: {
  name: string;
  label: string;
  type?: string;
  placeholder?: string;
  icon?: "mail" | "lock" | "user";
  defaultValue?: string;
  autoComplete?: string;
  required?: boolean;
}) {
  const Icon = icon === "mail" ? Mail : icon === "lock" ? Lock : icon === "user" ? UserRound : null;
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-white/50">
        {label}
      </span>
      <span className="relative block">
        {Icon && <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35" />}
        <input
          name={name}
          type={type}
          required={required}
          defaultValue={defaultValue}
          autoComplete={autoComplete}
          placeholder={placeholder}
          className="w-full rounded-xl border border-white/10 bg-white/[0.05] py-3 pl-10 pr-3 text-sm text-white outline-none transition placeholder:text-white/30 focus:border-purple-400/60 focus:bg-white/[0.08]"
        />
      </span>
    </label>
  );
}

function Feedback({ state }: { state: AuthState }) {
  if (!state?.error && !state?.message) return null;
  return (
    <div
      className={`flex items-start gap-2 rounded-xl border px-3 py-2.5 text-sm ${
        state.error
          ? "border-red-400/30 bg-red-500/10 text-red-200"
          : "border-emerald-400/30 bg-emerald-500/10 text-emerald-200"
      }`}
    >
      {state.error ? (
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      ) : (
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
      )}
      <span>{state.error ?? state.message}</span>
    </div>
  );
}

function SubmitButton({ pending, label }: { pending: boolean; label: string }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-500 via-fuchsia-500 to-blue-500 px-4 py-3 text-sm font-bold text-white shadow-xl shadow-purple-900/40 transition hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
    >
      {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
      {pending ? "Please wait…" : label}
    </button>
  );
}

export function GoogleButton({ label = "Continue with Google" }: { label?: string }) {
  return (
    <a
      href="/api/auth/google"
      className="flex w-full items-center justify-center gap-3 rounded-xl border border-white/12 bg-white/[0.04] px-4 py-3 text-sm font-semibold text-white/85 transition hover:border-white/25 hover:bg-white/[0.08]"
    >
      <svg viewBox="0 0 48 48" className="h-4 w-4" aria-hidden>
        <path
          fill="#EA4335"
          d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.5 2.5 30.1 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.8 6.1C12.3 13.2 17.7 9.5 24 9.5z"
        />
        <path
          fill="#4285F4"
          d="M46.1 24.5c0-1.6-.1-2.8-.4-4.1H24v8.3h12.6c-.3 2.1-1.7 5.2-4.9 7.3l7.6 5.9c4.5-4.2 6.8-10.3 6.8-17.4z"
        />
        <path
          fill="#FBBC05"
          d="M10.4 28.7A14.5 14.5 0 0 1 9.6 24c0-1.6.3-3.2.8-4.7l-7.8-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.8-6.1z"
        />
        <path
          fill="#34A853"
          d="M24 48c6.5 0 12-2.1 16-5.9l-7.6-5.9c-2 1.4-4.7 2.4-8.4 2.4-6.3 0-11.7-3.7-13.6-9.9l-7.8 6.1C6.5 42.6 14.6 48 24 48z"
        />
      </svg>
      {label}
    </a>
  );
}

export function LoginForm({ next = "/" }: { next?: string }) {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(signInAction, null);
  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <Feedback state={state} />
      <Field name="email" label="Email" type="email" icon="mail" placeholder="you@example.com" autoComplete="email" />
      <Field name="password" label="Password" type="password" icon="lock" placeholder="••••••••" autoComplete="current-password" />
      <SubmitButton pending={pending} label="Sign in" />
    </form>
  );
}

export function SignupForm({ next = "/" }: { next?: string }) {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(signUpAction, null);
  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <Feedback state={state} />
      <Field name="name" label="Name" icon="user" placeholder="Your name" autoComplete="name" />
      <Field name="email" label="Email" type="email" icon="mail" placeholder="you@example.com" autoComplete="email" />
      <Field name="password" label="Password" type="password" icon="lock" placeholder="At least 6 characters" autoComplete="new-password" />
      <SubmitButton pending={pending} label="Create free account" />
      <p className="text-[11px] leading-relaxed text-white/35">
        We will ask you to verify your email address next. Playlists, likes and AI playlist saving unlock after
        verification; browsing and playback stay open.
      </p>
    </form>
  );
}

export function ForgotForm() {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(requestPasswordResetAction, null);
  return (
    <div className="space-y-4">
      <form action={formAction} className="space-y-4">
        <Feedback state={state} />
        <Field name="email" label="Account email" type="email" icon="mail" placeholder="you@example.com" autoComplete="email" />
        <SubmitButton pending={pending} label="Create reset link" />
      </form>
      {state?.resetPath && (
        <Link
          href={state.resetPath}
          className="flex items-center justify-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/10 px-4 py-3 text-sm font-bold text-emerald-200 transition hover:bg-emerald-500/20"
        >
          Open reset link <ArrowRight className="h-4 w-4" />
        </Link>
      )}
      {state?.resetPath && (
        <p className="text-center text-[11px] text-white/35">
          This build has no outgoing mail server, so the reset link is shown here instead of being emailed.
          Connect an SMTP provider to deliver it by email.
        </p>
      )}
    </div>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(resetPasswordAction, null);
  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      <Feedback state={state} />
      <Field name="password" label="New password" type="password" icon="lock" placeholder="At least 6 characters" autoComplete="new-password" />
      <Field name="confirm" label="Confirm password" type="password" icon="lock" placeholder="Repeat the password" autoComplete="new-password" />
      <SubmitButton pending={pending} label="Update password & sign in" />
    </form>
  );
}
