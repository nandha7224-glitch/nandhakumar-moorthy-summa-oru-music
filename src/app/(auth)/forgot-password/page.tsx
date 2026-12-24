import Link from "next/link";
import { KeyRound } from "lucide-react";

import { ForgotForm } from "@/components/AuthForms";

export const metadata = { title: "Forgot password" };

export default function ForgotPasswordPage() {
  return (
    <div className="glass animate-fade-up w-full max-w-md rounded-3xl p-6 sm:p-8">
      <div className="mb-6">
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-purple-500/30 to-blue-500/20 text-purple-200">
          <KeyRound className="h-5 w-5" />
        </span>
        <h1 className="mt-4 text-2xl font-black tracking-tight">Forgot your password?</h1>
        <p className="mt-1 text-sm text-white/50">
          Enter the email on your account and we will create a secure reset link that stays valid for 60 minutes.
        </p>
      </div>

      <ForgotForm />

      <p className="mt-6 text-center text-xs text-white/45">
        <Link href="/login" className="font-semibold text-purple-300 hover:text-purple-200">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
