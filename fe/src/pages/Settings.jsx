import { tr } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { CheckCircle2, Eye, EyeOff, KeyRound, Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { PublicLayout } from "@/component/PublicLayout";
import { AvatarEditor } from "@/component/AvatarEditor";
import { UserAvatar } from "@/component/UserAvatar";
import "@/css/admin-soft.css";
import { useSeo } from "@/lib/seo";

const PasswordInput = ({ show, ...props }) => <input {...props} type={show ? "text" : "password"} className="sbf-input soft-inset" />;

/** Guest settings: profile photo and password. */
export default function Settings() {
  const { user } = useAuth();
  useSeo({ title: tr("Settings"), noindex: true });
  const [hasPassword, setHasPassword] = useState(true);
  const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  // Google accounts have no password yet: they set one without the "current password" field.
  useEffect(() => {
    api("/auth/me")
      .then((d) => setHasPassword(d.user?.hasPassword !== false))
      .catch(() => {});
  }, []);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setDone(false);
    if (form.newPassword.length < 8) return setError(tr("The new password must be at least 8 characters."));
    if (form.newPassword !== form.confirm) return setError(tr("The two new passwords do not match."));
    setBusy(true);
    try {
      await api("/auth/me/password", {
        method: "PATCH",
        body: { ...(hasPassword ? { currentPassword: form.currentPassword } : {}), newPassword: form.newPassword },
      });
      setForm({ currentPassword: "", newPassword: "", confirm: "" });
      setHasPassword(true);
      setDone(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <PublicLayout>
      <div className="admin-soft sbk sset">
        <header className="sbk-head sbk-head-row soft-raised">
          <div className="sbk-hello">
            <span className="sbk-avatar">
              <UserAvatar user={user} />
            </span>
            <span>
              <small>{user.name} · {user.email}</small>
              <h1>{tr("Settings")}</h1>
            </span>
          </div>
        </header>

        <section className="sset-card soft-raised" aria-label={tr("Profile photo")}>
          <AvatarEditor />
        </section>

        <section className="sset-card soft-raised" aria-labelledby="sset-password">
          <h2 id="sset-password" className="sset-title">
            <KeyRound size={17} /> {hasPassword ? tr("Change password") : tr("Set a password")}
          </h2>
          {!hasPassword && <p className="sset-note">{tr("You signed in with Google. Set a password to also sign in with your email.")}</p>}
          <form onSubmit={submit} className="sset-form">
            {hasPassword && (
              <label className="sset-field">
                <span className="sbf-label">{tr("Current password")}</span>
                <PasswordInput show={show} required autoComplete="current-password" value={form.currentPassword} onChange={set("currentPassword")} />
              </label>
            )}
            <div className="sset-pair">
              <label className="sset-field">
                <span className="sbf-label">{tr("New password")}</span>
                <PasswordInput show={show} required minLength={8} autoComplete="new-password" value={form.newPassword} onChange={set("newPassword")} />
              </label>
              <label className="sset-field">
                <span className="sbf-label">{tr("Repeat new password")}</span>
                <PasswordInput show={show} required minLength={8} autoComplete="new-password" value={form.confirm} onChange={set("confirm")} />
              </label>
            </div>
            <div className="sset-row">
              <button type="button" className="sset-show" onClick={() => setShow((v) => !v)}>
                {show ? <EyeOff size={15} /> : <Eye size={15} />} {show ? tr("Hide") : tr("Show")} {tr("passwords")}
              </button>
              <button type="submit" className="sbk-new soft-primary soft-btn" disabled={busy}>
                {busy ? <Loader2 size={16} className="animate-spin" /> : <KeyRound size={16} />} {hasPassword ? tr("Update password") : tr("Set password")}
              </button>
            </div>
            {error && <p className="savatar-error">{error}</p>}
            {done && (
              <p className="sset-done">
                <CheckCircle2 size={16} /> {tr("Password updated. Other devices have been signed out.")}
              </p>
            )}
          </form>
        </section>
      </div>
    </PublicLayout>
  );
}
