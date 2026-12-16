import { tr } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { CheckCircle2, Eye, EyeOff, KeyRound, Loader2, ShieldAlert } from "lucide-react";
import { api } from "@/lib/api";
import { homeFor } from "@/lib/roles";
import { useAuth } from "@/context/AuthContext";
import { PublicLayout } from "@/component/PublicLayout";
import { ErrorText } from "@/component/admin/ui";
import { useSeo } from "@/lib/seo";

export const PasswordCard = ({ icon, eyebrow, title, subtitle, children }) => {
  const Icon = icon;
  return (
  <div className="mx-auto w-full max-w-md">
    <div className="lux-card p-7 md:p-9 text-left animate-rise">
      <div className="mb-6 flex flex-col items-center text-center">
        <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary/12 text-primary">
          <Icon className="h-6 w-6" strokeWidth={1.6} />
        </span>
        <p className="lux-eyebrow">{eyebrow}</p>
        <h1 className="mt-2 font-serif text-2xl md:text-3xl font-semibold text-foreground">{title}</h1>
        {subtitle && <p className="mt-2 text-[13px] text-muted-foreground">{subtitle}</p>}
      </div>
      {children}
    </div>
  </div>
  );
};

const PasswordInput = ({ value, onChange, placeholder, autoFocus }) => {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        type={show ? "text" : "password"}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoFocus={autoFocus}
        autoComplete="new-password"
        minLength={8}
        required
        className="w-full rounded-xl border border-border bg-background px-4 py-3 pr-11 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
      />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        aria-label={show ? tr("Hide password") : tr("Show password")}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
};

/** /reset-password?token=… – the link from the "forgot password" email. */
export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const navigate = useNavigate();
  const { setUser, openAuth } = useAuth();
  const [check, setCheck] = useState({ loading: true, valid: false, email: null });
  const [form, setForm] = useState({ password: "", confirm: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);

  useSeo({ title: tr("Reset password"), noindex: true });

  useEffect(() => {
    if (!token) {
      setCheck({ loading: false, valid: false, email: null });
      return;
    }
    api(`/auth/reset-password/check?token=${encodeURIComponent(token)}`)
      .then((d) => setCheck({ loading: false, valid: d.valid, email: d.email }))
      .catch(() => setCheck({ loading: false, valid: false, email: null }));
  }, [token]);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.password.length < 8) return setError(tr("Password must be at least 8 characters."));
    if (form.password !== form.confirm) return setError(tr("Passwords do not match."));
    setBusy(true);
    try {
      const { user } = await api("/auth/reset-password", { method: "POST", body: { token, password: form.password } });
      setUser(user);
      setDone(user);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  let content;
  if (check.loading) {
    content = (
      <div className="flex justify-center py-16 text-primary">
        <Loader2 className="h-7 w-7 animate-spin" />
      </div>
    );
  } else if (done) {
    content = (
      <PasswordCard icon={CheckCircle2} eyebrow={tr("All done")} title={tr("Password changed")} subtitle={tr("You are now logged in with your new password.")}>
        <button type="button" onClick={() => navigate(homeFor(done), { replace: true })} className="btn-lux w-full">
          {tr("Continue")}
        </button>
      </PasswordCard>
    );
  } else if (!check.valid) {
    content = (
      <PasswordCard
        icon={ShieldAlert}
        eyebrow={tr("Invalid link")}
        title={tr("This link has expired")}
        subtitle={tr("A reset link works once and is valid for 30 minutes. Please request a new one.")}
      >
        <Link to="/forgot-password" className="btn-lux w-full">
          {tr("Send a new link")}
        </Link>
      </PasswordCard>
    );
  } else {
    content = (
      <PasswordCard
        icon={KeyRound}
        eyebrow={tr("Account recovery")}
        title={tr("New password")}
        subtitle={check.email ? tr("For {email}", { email: check.email }) : undefined}
      >
        <form onSubmit={submit} className="space-y-4">
          <ErrorText>{error}</ErrorText>
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">{tr("New password")}</span>
            <PasswordInput
              autoFocus
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder={tr("At least 8 characters")}
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">{tr("Confirm password")}</span>
            <PasswordInput value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} placeholder={tr("Repeat password")} />
          </label>
          <button type="submit" disabled={busy} className="btn-lux w-full disabled:opacity-60">
            {busy && <Loader2 className="h-4 w-4 animate-spin" />} {tr("Save new password")}
          </button>
          <p className="text-center text-xs text-muted-foreground">
            {tr("Other devices will be logged out.")}{" "}
            <button type="button" onClick={() => openAuth("login")} className="font-semibold text-primary hover:underline">
              {tr("Log in")}
            </button>
          </p>
        </form>
      </PasswordCard>
    );
  }

  return <PublicLayout>{content}</PublicLayout>;
}
