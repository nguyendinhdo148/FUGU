import { tr } from "@/lib/i18n";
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

  useSeo({ title: tr("Forgot password"), noindex: true });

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
          eyebrow={tr("Email sent")}
          title={tr("Check your email")}
          subtitle={tr("If {email} has an account, we have sent a password reset link (valid for {minutes} minutes). Please also check your spam folder.", sent)}
        >
          <button type="button" onClick={() => setSent(null)} className="btn-ghost-lux w-full">
            {tr("Use a different email")}
          </button>
        </PasswordCard>
      ) : (
        <PasswordCard
          icon={Mail}
          eyebrow={tr("Account recovery")}
          title={tr("Forgot password?")}
          subtitle={tr("Enter the email you signed up with and we will send you a reset link.")}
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
              {busy && <Loader2 className="h-4 w-4 animate-spin" />} {tr("Send reset link")}
            </button>
            <p className="text-center text-xs text-muted-foreground">
              {tr("Remembered it?")}{" "}
              <button type="button" onClick={() => openAuth("login")} className="font-semibold text-primary hover:underline">
                {tr("Log in")}
              </button>
            </p>
          </form>
        </PasswordCard>
      )}
    </PublicLayout>
  );
}
