import Link from "next/link";
import { ShieldCheck } from "lucide-react";

import { ResetForm } from "@/components/AuthForms";

export const metadata = { title: "Reset password" };

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const params = await searchParams;
  const token = typeof params.token === "string" ? params.token : "";

  return (
    <div className="glass animate-fade-up w-full max-w-md rounded-3xl p-6 sm:p-8">
      <div className="mb-6">
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-purple-500/30 to-blue-500/20 text-purple-200">
          <ShieldCheck className="h-5 w-5" />
        </span>
        <h1 className="mt-4 text-2xl font-black tracking-tight">Choose a new password</h1>
        <p className="mt-1 text-sm text-white/50">
          Your reset link is single-use. Once updated you will be signed in automatically.
        </p>
      </div>

      {token ? (
        <ResetForm token={token} />
      ) : (
        <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
          This page needs a reset token.{" "}
          <Link href="/forgot-password" className="font-bold underline">
            Request a new link
          </Link>
          .
        </div>
      )}

      <p className="mt-6 text-center text-xs text-white/45">
        <Link href="/login" className="font-semibold text-purple-300 hover:text-purple-200">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
