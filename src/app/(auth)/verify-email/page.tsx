import Link from "next/link";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { ShieldCheck } from "lucide-react";

import { VerifyEmailForm } from "@/components/VerifyEmailForm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const metadata = { title: "Verify your email" };

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const next = typeof params.next === "string" && params.next.startsWith("/") ? params.next : "/";
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent("/verify-email")}`);
  if (user.emailVerified) redirect(next);

  const rows = await db.select({ verifyToken: users.verifyToken }).from(users).where(eq(users.id, user.id)).limit(1);
  const token = rows[0]?.verifyToken ?? "";

  return (
    <div className="glass animate-fade-up w-full max-w-md rounded-3xl p-6 sm:p-8">
      <span className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-violet-500/30 to-cyan-400/20 text-violet-200">
        <ShieldCheck className="h-5 w-5" />
      </span>
      <h1 className="mt-4 text-2xl font-black tracking-tight">Verify your email</h1>
      <p className="mt-1.5 text-sm text-white/50">
        We sent a verification link to <span className="font-semibold text-white/80">{user.email}</span>. Account features
        — playlists, likes, saving AI results — unlock once your address is verified. Browsing and playback stay open.
      </p>

      <div className="mt-6">
        <VerifyEmailForm next={next} presetToken={token} />
      </div>

      <p className="mt-6 text-center text-xs text-white/45">
        <Link href="/" className="font-semibold text-violet-300 hover:text-violet-200">
          Keep browsing without verifying
        </Link>
      </p>
    </div>
  );
}
