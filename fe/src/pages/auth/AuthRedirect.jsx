import { useEffect } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { homeFor } from "@/lib/roles";
import { Home } from "@/pages/Home";

/** /login and /register: the home page with the sign-in popup open (returns to `state.from` afterwards). */
export default function AuthRedirect({ mode }) {
  const { user, status, openAuth } = useAuth();
  const from = useLocation().state?.from;
  const signedOut = status === "ready" && !user;

  useEffect(() => {
    if (signedOut) openAuth(mode, from);
  }, [signedOut, mode, from, openAuth]);

  if (user) return <Navigate to={from || homeFor(user)} replace />;
  return <Home />;
}
