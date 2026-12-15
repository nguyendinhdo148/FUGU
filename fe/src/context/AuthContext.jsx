/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { homeFor } from "@/lib/roles";
import { AuthModal } from "@/component/AuthModal";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | ready
  const [authModal, setAuthModal] = useState(null); // { mode, next } while the sign-in popup is open
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    let cancelled = false;
    api("/auth/me")
      .then((data) => !cancelled && setUser(data.user))
      .catch(() => !cancelled && setUser(null))
      .finally(() => !cancelled && setStatus("ready"));
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email, password) => {
    const data = await api("/auth/login", { method: "POST", body: { email, password } });
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await api("/auth/register", { method: "POST", body: payload });
    setUser(data.user);
    return data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api("/auth/logout", { method: "POST" });
    } finally {
      setUser(null);
    }
  }, []);

  /** Open the sign-in popup over the current page; `next` = where to go after signing in. */
  const openAuth = useCallback((mode = "login", next) => setAuthModal({ mode, next }), []);

  const onAuthPage = location.pathname === "/login" || location.pathname === "/register";
  const closeAuth = useCallback(() => {
    setAuthModal(null);
    if (onAuthPage) navigate("/", { replace: true });
  }, [onAuthPage, navigate]);

  const onAuthSuccess = useCallback(
    (signedIn) => {
      const next = authModal?.next;
      setUser(signedIn);
      setAuthModal(null);
      if (next || onAuthPage) navigate(next || homeFor(signedIn), { replace: onAuthPage });
    },
    [authModal, onAuthPage, navigate]
  );

  /** Frame menu link (main-site nav): close the popup and go there, scrolling to the #section if any. */
  const onAuthNavigate = useCallback(
    (to) => {
      setAuthModal(null);
      const [path, hash] = to.split("#");
      navigate(path || "/");
      if (hash) setTimeout(() => document.getElementById(hash)?.scrollIntoView({ behavior: "smooth" }), 400);
    },
    [navigate]
  );

  const value = useMemo(() => {
    const permissions = user?.permissions || [];
    return {
      user,
      setUser,
      status,
      login,
      register,
      logout,
      openAuth,
      isAdmin: user?.role === "admin",
      can: (permission) => permissions.includes(permission),
      // Admin area is for anyone whose role can open the dashboard (admin, staff).
      canEnterAdmin: permissions.includes("dashboard:view"),
    };
  }, [user, status, login, register, logout, openAuth]);

  return (
    <AuthContext.Provider value={value}>
      {children}
      {authModal && (
        <AuthModal
          mode={authModal.mode}
          next={authModal.next}
          onClose={closeAuth}
          onSuccess={onAuthSuccess}
          onNavigate={onAuthNavigate}
        />
      )}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
};
