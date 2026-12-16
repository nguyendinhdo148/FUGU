import { tr } from "@/lib/i18n";
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, Loader2, ShieldAlert } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { PublicLayout } from "@/component/PublicLayout";
import { PasswordCard } from "./ResetPassword";
import { useSeo } from "@/lib/seo";

/** /verify-email?token=… – the link from the sign-up email. */
export default function VerifyEmail() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const { user, setUser } = useAuth();
  const [state, setState] = useState({ status: token ? "loading" : "error", message: "" });
  const sent = useRef(false);

  useSeo({ title: tr("Verify email"), noindex: true });

  useEffect(() => {
    if (!token || sent.current) return;
    sent.current = true; // StrictMode runs effects twice; the token works only once
    api("/auth/verify-email", { method: "POST", body: { token } })
      .then(() => {
        setState({ status: "done", message: "" });
        api("/auth/me")
          .then((d) => setUser(d.user))
          .catch(() => {});
      })
      .catch((err) => setState({ status: "error", message: err.message }));
  }, [token, setUser]);

  return (
    <PublicLayout>
      {state.status === "loading" ? (
        <PasswordCard icon={Loader2} eyebrow={tr("One moment")} title={tr("Verifying your email…")} />
      ) : state.status === "done" ? (
        <PasswordCard
          icon={CheckCircle2}
          eyebrow={tr("Email verified")}
          title={tr("You're all set")}
          subtitle={tr("Thank you! Your email is confirmed – you can now book a table online.")}
        >
          <Link to={user ? "/booking" : "/login"} className="btn-lux w-full">
            {user ? tr("Book a table") : tr("Login")}
          </Link>
        </PasswordCard>
      ) : (
        <PasswordCard
          icon={ShieldAlert}
          eyebrow={tr("Invalid link")}
          title={tr("This link doesn't work")}
          subtitle={
            `${state.message || tr("The verification link is missing.")} ${tr("Sign in and use “Resend link” to get a new one.")}`
          }
        >
          <Link to={user ? "/booking" : "/login"} className="btn-lux w-full">
            {user ? tr("Go to booking") : tr("Login")}
          </Link>
        </PasswordCard>
      )}
    </PublicLayout>
  );
}
