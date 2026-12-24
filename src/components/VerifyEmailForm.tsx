"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2, Loader2, MailCheck, RefreshCw } from "lucide-react";

import {
  resendVerificationAction,
  verifyEmailAction,
  type AuthState,
} from "@/app/actions";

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

export function VerifyEmailForm({ next = "/", presetToken = "" }: { next?: string; presetToken?: string }) {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(verifyEmailAction, null);
  const [resendState, resendAction, resendPending] = useActionState<AuthState, FormData>(
    resendVerificationAction,
    null,
  );

  return (
    <div className="space-y-5">
      {presetToken && (
        <div className="rounded-2xl border border-violet-400/40 bg-violet-500/10 p-4">
          <p className="flex items-center gap-2 text-sm font-bold text-violet-100">
            <MailCheck className="h-4 w-4" /> Your verification link
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-white/55">
            No outgoing mail server is configured on this deployment, so the link is shown here instead of being
            emailed. Connect an SMTP or Resend key to deliver it to your inbox.
          </p>
          <form action={formAction} className="mt-3">
            <input type="hidden" name="token" value={presetToken} />
            <input type="hidden" name="next" value={next} />
            <button
              type="submit"
              disabled={pending}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-400 px-4 py-3 text-sm font-bold text-white transition hover:brightness-110 disabled:opacity-60"
            >
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <MailCheck className="h-4 w-4" />}
              {pending ? "Verifying…" : "Verify my email now"}
            </button>
          </form>
        </div>
      )}

      <form action={formAction} className="space-y-3">
        <Feedback state={state} />
        {!presetToken && <input type="hidden" name="next" value={next} />}
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-white/50">
            Verification token
          </span>
          <input
            name="token"
            required
            defaultValue={presetToken}
            placeholder="Paste the token from your verification email"
            className="w-full rounded-xl border border-white/10 bg-white/[0.05] px-3 py-3 text-sm text-white outline-none transition placeholder:text-white/30 focus:border-violet-400/70"
          />
        </label>
        {presetToken && <input type="hidden" name="next" value={next} />}
        <button
          type="submit"
          disabled={pending}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/12 px-4 py-3 text-sm font-bold text-white/85 transition hover:border-violet-400/60 hover:text-white disabled:opacity-60"
        >
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <MailCheck className="h-4 w-4" />}
          Verify with token
        </button>
      </form>

      <form action={resendAction} className="space-y-2">
        <Feedback state={resendState} />
        <button
          type="submit"
          disabled={resendPending}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-xs font-bold text-white/60 transition hover:border-white/25 hover:text-white disabled:opacity-60"
        >
          {resendPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
          Create a fresh verification link
        </button>
      </form>
    </div>
  );
}
