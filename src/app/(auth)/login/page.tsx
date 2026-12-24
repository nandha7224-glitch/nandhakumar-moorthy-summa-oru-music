import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertTriangle, LockKeyhole } from "lucide-react";

import { GoogleButton, LoginForm } from "@/components/AuthForms";
import { getCurrentUser } from "@/lib/auth";

export const metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;
  const user = await getCurrentUser();
  if (user) redirect("/");

  const next = typeof params.next === "string" && params.next.startsWith("/") ? params.next : "/";
  const googleError = params.error === "google_not_configured";

  return (
    <div className="glass animate-fade-up w-full max-w-md rounded-3xl p-6 sm:p-8">
      <div className="mb-6">
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-purple-500/30 to-blue-500/20 text-purple-200">
          <LockKeyhole className="h-5 w-5" />
        </span>
        <h1 className="mt-4 text-2xl font-black tracking-tight">Welcome back</h1>
        <p className="mt-1 text-sm text-white/50">
          Sign in to reach your playlists, favourites and recently played songs.
        </p>
      </div>

      {googleError && (
        <div className="mb-4 flex items-start gap-2 rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-2.5 text-sm text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Google sign-in is not configured on this deployment. Add <code>GOOGLE_CLIENT_ID</code> and{" "}
            <code>GOOGLE_CLIENT_SECRET</code> to enable it, or use email and password.
          </span>
        </div>
      )}

      <LoginForm next={next} />

      <div className="my-5 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-wider text-white/30">
        <span className="h-px flex-1 bg-white/10" /> or <span className="h-px flex-1 bg-white/10" />
      </div>

      <GoogleButton />

      <div className="mt-6 flex items-center justify-between text-xs">
        <Link href="/forgot-password" className="font-semibold text-white/55 transition hover:text-white">
          Forgot password?
        </Link>
        <Link href="/signup" className="font-semibold text-purple-300 transition hover:text-purple-200">
          Create an account
        </Link>
      </div>

      <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-xs text-white/50">
        <p className="font-bold text-white/70">Demo accounts</p>
        <p className="mt-1.5">
          Listener — <span className="text-white/80">listener@nandhalistern.com</span> / listener123
        </p>
        <p className="mt-0.5">
          Admin — <span className="text-white/80">admin@nandhalistern.com</span> / admin123
        </p>
      </div>
    </div>
  );
}
