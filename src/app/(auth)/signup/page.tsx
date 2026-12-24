import Link from "next/link";
import { redirect } from "next/navigation";
import { UserPlus } from "lucide-react";

import { GoogleButton, SignupForm } from "@/components/AuthForms";
import { getCurrentUser } from "@/lib/auth";

export const metadata = { title: "Create account" };

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const user = await getCurrentUser();
  if (user) redirect("/");
  const next = typeof params.next === "string" && params.next.startsWith("/") ? params.next : "/";

  return (
    <div className="glass animate-fade-up w-full max-w-md rounded-3xl p-6 sm:p-8">
      <div className="mb-6">
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-purple-500/30 to-blue-500/20 text-purple-200">
          <UserPlus className="h-5 w-5" />
        </span>
        <h1 className="mt-4 text-2xl font-black tracking-tight">Create your free account</h1>
        <p className="mt-1 text-sm text-white/50">
          Playlists, favourites, recently played history — completely free, no card required.
        </p>
      </div>

      <SignupForm next={next} />

      <div className="my-5 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-wider text-white/30">
        <span className="h-px flex-1 bg-white/10" /> or <span className="h-px flex-1 bg-white/10" />
      </div>

      <GoogleButton label="Sign up with Google" />

      <p className="mt-6 text-center text-xs text-white/45">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-purple-300 hover:text-purple-200">
          Sign in
        </Link>
      </p>
    </div>
  );
}
