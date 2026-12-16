import { tr } from "@/lib/i18n";
import { useState } from "react";
import { useLocation } from "react-router-dom";
import { Loader2, MailCheck, X } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

/** "Check your inbox" + resend button, shown while a signed-up guest hasn't verified their email. */
export const VerifyEmailNotice = ({ className = "", onDismiss }) => {
  const { user } = useAuth();
  const [state, setState] = useState({ busy: false, msg: "", error: false });

  const resend = async () => {
    setState({ busy: true, msg: "", error: false });
    try {
      await api("/auth/verify-email/resend", { method: "POST" });
      setState({ busy: false, msg: "Sent! Please check your inbox (and spam folder).", error: false });
    } catch (err) {
      setState({ busy: false, msg: err.message, error: true });
    }
  };

  return (
    <div className={`verify-note ${className}`} role="status">
      <MailCheck className="verify-note-icon" strokeWidth={1.6} />
      <div className="verify-note-body">
        <p className="verify-note-title">{tr("Please verify your email")}</p>
        <p className="verify-note-text">
          {tr("We sent a link to")} <strong>{user?.email}</strong>{tr(". Verify it to book a table online.")}
        </p>
        <div className="verify-note-actions">
          <button type="button" onClick={resend} disabled={state.busy} className="verify-note-btn">
            {state.busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {tr("Resend link")}
          </button>
          {state.msg && <span className={state.error ? "verify-note-err" : "verify-note-ok"}>{state.msg}</span>}
        </div>
      </div>
      {onDismiss && (
        <button type="button" onClick={onDismiss} className="verify-note-close" aria-label={tr("Dismiss")}>
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
};

/** Small floating reminder on public pages (dismissible for this browser session). */
export const VerifyEmailToast = () => {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [hidden, setHidden] = useState(() => sessionStorage.getItem("verify-note-hidden") === "1");
  if (!user || user.emailVerified !== false || hidden) return null;
  if (pathname.startsWith("/admin") || pathname === "/booking" || pathname === "/verify-email") return null;
  return (
    <VerifyEmailNotice
      className="verify-note-float"
      onDismiss={() => {
        sessionStorage.setItem("verify-note-hidden", "1");
        setHidden(true);
      }}
    />
  );
};
