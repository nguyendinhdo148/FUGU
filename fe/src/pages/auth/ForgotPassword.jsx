import { useState } from "react";
import { Loader2, Mail, MailCheck } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { PublicLayout } from "@/component/PublicLayout";
import { ErrorText } from "@/component/admin/ui";
import { PasswordCard } from "./ResetPassword";
import { useSeo } from "@/lib/seo";

/** /forgot-password – ask for a reset link by email (same as "Forgot password?" in the sign-in popup). */
export default function ForgotPassword() {
  const { openAuth } = useAuth();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(null);

  useSeo({ title: "Forgot password", noindex: true });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const data = await api("/auth/forgot-password", { method: "POST", body: { email } });
      setSent({ email: email.trim(), minutes: data.minutes || 30 });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <PublicLayout>
      {sent ? (
        <PasswordCard
          icon={MailCheck}
          eyebrow="Email sent"
          title="Check your email"
          subtitle={`If ${sent.email} has an account, we have sent a password reset link (valid for ${sent.minutes} minutes). Please also check your spam folder.`}
        >
          <button type="button" onClick={() => setSent(null)} className="btn-ghost-lux w-full">
            Use a different email
          </button>
        </PasswordCard>
      ) : (
        <PasswordCard
          icon={Mail}
          eyebrow="Account recovery"
          title="Forgot password?"
          subtitle="Enter the email you signed up with and we will send you a reset link."
        >
          <form onSubmit={submit} className="space-y-4">
            <ErrorText>{error}</ErrorText>
            <input
              type="email"
              required
              autoFocus
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@email.com"
              className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
            <button type="submit" disabled={busy} className="btn-lux w-full disabled:opacity-60">
              {busy && <Loader2 className="h-4 w-4 animate-spin" />} Send reset link
            </button>
            <p className="text-center text-xs text-muted-foreground">
              Remembered it?{" "}
              <button type="button" onClick={() => openAuth("login")} className="font-semibold text-primary hover:underline">
                Log in
              </button>
            </p>
          </form>
        </PasswordCard>
      )}
    </PublicLayout>
  );
}
