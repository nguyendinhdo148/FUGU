import { tr, useLang } from "@/lib/i18n";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, Moon, Sun, X } from "lucide-react";
import { api } from "@/lib/api";
import { cdn } from "@/lib/cdn";
import "@/css/admin-soft.css";

/**
 * Sign-in / sign-up / password-recovery card in the soft style of the DL_SoftUI_Dashboard login screen.
 * Same contract as before: onSuccess(user) after signing in, onClose() to dismiss.
 */

const TITLES = {
  login: { title: "Login", sub: "Maxim Saigon · Restaurant & Lounge" },
  register: { title: "Sign up", sub: "Create an account to book faster" },
  recover: { title: "Forgot password", sub: "We will email you a reset link" },
};

const friendly = (error, mode) => {
  if (!error.status) return tr("Cannot reach the server. Please try again in a few minutes.");
  if (error.status === 401) return tr("Incorrect email or password.");
  if (error.status === 403) return tr("This account is locked. Please contact the restaurant.");
  if (error.status === 409) return tr("This email already has an account. Please log in.");
  if (error.status === 429) return tr("Too many attempts. Please wait a few minutes and try again.");
  if (error.status === 400 && mode === "register") {
    const m = error.raw || "";
    if (/password/i.test(m)) return tr("Password must be at least 8 characters.");
    if (/phone/i.test(m)) return tr("Please enter a valid phone number.");
    if (/email/i.test(m)) return tr("Please enter a valid email.");
    if (/name/i.test(m)) return tr("Please enter your full name.");
  }
  return tr("Something went wrong. Please try again.");
};

const useDarkToggle = () => {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));
  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {
      /* ignore */
    }
  };
  return [dark, toggle];
};

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const AuthModal = ({ mode: initialMode = "login", onClose, onSuccess }) => {
  const [mode, setMode] = useState(initialMode === "register" ? "register" : "login");
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [googleId, setGoogleId] = useState(null);
  const [dark, toggleDark] = useDarkToggle();
  const cardRef = useRef(null);
  const contentRef = useRef(null);
  const firstRef = useRef(null);
  const googleRef = useRef(null);
  const lastHeight = useRef(0);
  const logoRef = useRef(null);

  // Escape closes, the page behind does not scroll.
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !busy && onClose();
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose, busy]);

  // The card grows / shrinks smoothly between login, register and recovery.
  useLayoutEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    const height = card.offsetHeight;
    if (lastHeight.current && lastHeight.current !== height && !reduced()) {
      card.animate([{ height: `${lastHeight.current}px` }, { height: `${height}px` }], {
        duration: 320,
        easing: "cubic-bezier(.2,.8,.2,1)",
      });
      contentRef.current?.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], {
        duration: 260,
        delay: 60,
        easing: "cubic-bezier(.2,.8,.2,1)",
        fill: "backwards",
      });
    }
    lastHeight.current = height;
    firstRef.current?.focus({ preventScroll: true });
  }, [mode]);

  /** Card → circle → spin → gone (after the template's sign-in sequence), then hand over. */
  const finish = async (user) => {
    const card = cardRef.current;
    if (card && !reduced() && card.animate) {
      const r = card.getBoundingClientRect();
      const size = 84;
      const ease = "cubic-bezier(.2,.8,.2,1)";
      await contentRef.current.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: "forwards" }).finished;
      await card.animate(
        [
          { width: `${r.width}px`, height: `${r.height}px`, borderRadius: "26px" },
          { width: `${size}px`, height: `${size}px`, borderRadius: `${size / 2}px` },
        ],
        { duration: 340, easing: "ease-in-out", fill: "forwards" }
      ).finished;
      card.style.width = `${size}px`;
      card.style.height = `${size}px`;
      card.style.borderRadius = "50%";
      logoRef.current?.animate([{ opacity: 0, transform: "scale(.6)" }, { opacity: 1, transform: "scale(1)" }], { duration: 200, easing: ease, fill: "forwards" });
      await card.animate([{ transform: "perspective(500px) rotateY(0)" }, { transform: "perspective(500px) rotateY(360deg)" }], {
        duration: 760,
        easing: "cubic-bezier(.35,.08,.65,.92)",
      }).finished;
      await card.animate([{ transform: "scale(1)", opacity: 1 }, { transform: "scale(.4)", opacity: 0 }], {
        duration: 220,
        easing: ease,
        fill: "forwards",
      }).finished;
    }
    onSuccess(user);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setError("");
    setNotice("");
    setBusy(true);
    try {
      if (mode === "recover") {
        await api("/auth/forgot-password", { method: "POST", body: { email: form.email.trim() } });
        setNotice("If this email has an account, we have sent a password reset link. Please check your inbox (and spam folder).");
        setBusy(false);
        return;
      }
      const body =
        mode === "register"
          ? { name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim(), password: form.password }
          : { email: form.email.trim(), password: form.password };
      const data = await api(`/auth/${mode}`, { method: "POST", body });
      await finish(data.user);
    } catch (err) {
      setError(friendly(err, mode));
      setBusy(false);
    }
  };

  // Google Identity Services button (only when the server has a client id).
  useEffect(() => {
    let cancelled = false;
    api("/auth/google/config")
      .then(({ clientId }) => !cancelled && clientId && setGoogleId(clientId))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);
  const lang = useLang();
  const finishRef = useRef(finish);
  useLayoutEffect(() => {
    finishRef.current = finish;
  });
  useEffect(() => {
    if (!googleId || mode === "recover") return undefined;
    const render = () => {
      const target = googleRef.current;
      if (!target || !window.google?.accounts?.id) return;
      window.google.accounts.id.initialize({
        client_id: googleId,
        ux_mode: "popup",
        use_fedcm_for_button: true,
        callback: async ({ credential }) => {
          setBusy(true);
          setError("");
          try {
            const data = await api("/auth/google", { method: "POST", body: { credential } });
            await finishRef.current(data.user);
          } catch (err) {
            setError(friendly(err, "login"));
            setBusy(false);
          }
        },
      });
      target.innerHTML = "";
      window.google.accounts.id.renderButton(target, {
        theme: dark ? "filled_black" : "outline",
        size: "large",
        shape: "pill",
        text: "continue_with",
        locale: lang,
        width: Math.min(360, Math.max(220, Math.round(target.getBoundingClientRect().width || 300))),
      });
    };
    if (window.google?.accounts?.id) {
      render();
      return undefined;
    }
    let script = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (!script) {
      script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      document.head.append(script);
    }
    script.addEventListener("load", render);
    return () => script.removeEventListener("load", render);
  }, [googleId, mode, dark, lang]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const switchTo = (next) => {
    setError("");
    setNotice("");
    setMode(next);
  };
  const ready =
    mode === "recover"
      ? /\S+@\S+\.\S+/.test(form.email)
      : mode === "register"
        ? form.name.trim() && /\S+@\S+\.\S+/.test(form.email) && form.phone.trim().length >= 8 && form.password.length >= 8
        : /\S+@\S+\.\S+/.test(form.email) && form.password.length > 0;
  const { title, sub } = TITLES[mode];

  return createPortal(
    <div className="admin-soft soft-auth" role="dialog" aria-modal="true" aria-labelledby="soft-auth-title" onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <div ref={cardRef} className="soft-auth-card">
        <img ref={logoRef} src={cdn("logotab2.jpg", "f_auto,q_auto,w_200")} alt="" className="soft-auth-logo" aria-hidden="true" />
        <div ref={contentRef} className="soft-auth-content">
          <header className="soft-auth-head">
            <div>
              <h1 id="soft-auth-title" key={mode} className="sx-title-text">
                {tr(title)}
              </h1>
              <p>{tr(sub)}</p>
            </div>
            <div className="flex gap-2">
              <button type="button" className="soft-auth-round soft-btn" onClick={toggleDark} aria-label={dark ? tr("Light mode") : tr("Dark mode")} title={dark ? tr("Light mode") : tr("Dark mode")}>
                {dark ? <Moon key="m" className="soft-auth-theme" /> : <Sun key="s" className="soft-auth-theme" />}
              </button>
              <button type="button" className="soft-auth-round soft-btn" onClick={onClose} aria-label={tr("Close")} disabled={busy}>
                <X className="h-4 w-4" />
              </button>
            </div>
          </header>

          <form className="soft-auth-form" onSubmit={submit} noValidate>
            {mode === "register" && (
              <div className="soft-auth-field">
                <label htmlFor="sa-name">{tr("Full name")}</label>
                <input ref={firstRef} id="sa-name" autoComplete="name" maxLength={80} value={form.name} onChange={set("name")} required />
              </div>
            )}
            <div className="soft-auth-field">
              <label htmlFor="sa-email">Email</label>
              <input
                ref={mode === "register" ? undefined : firstRef}
                id="sa-email"
                type="email"
                inputMode="email"
                autoCapitalize="none"
                autoComplete="email"
                placeholder="you@email.com"
                maxLength={254}
                value={form.email}
                onChange={set("email")}
                aria-invalid={Boolean(error) || undefined}
                required
              />
            </div>
            {mode === "register" && (
              <div className="soft-auth-field">
                <label htmlFor="sa-phone">{tr("Phone number")}</label>
                <input id="sa-phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="09xx xxx xxx" maxLength={20} value={form.phone} onChange={set("phone")} required />
              </div>
            )}
            {mode !== "recover" && (
              <div className="soft-auth-field">
                <label htmlFor="sa-password">{tr("Password")}</label>
                <div className="soft-auth-password">
                  <input
                    id="sa-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={mode === "register" ? "new-password" : "current-password"}
                    placeholder={mode === "register" ? tr("At least 8 characters") : undefined}
                    maxLength={128}
                    value={form.password}
                    onChange={set("password")}
                    aria-invalid={Boolean(error) || undefined}
                    required
                  />
                  <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? tr("Hide password") : tr("Show password")}>
                    {showPassword ? tr("Hide") : tr("Show")}
                  </button>
                </div>
              </div>
            )}

            {error && (
              <p className="soft-auth-error" role="alert">
                {error}
              </p>
            )}
            {notice && (
              <p className="soft-auth-notice" role="status">
                {notice}
              </p>
            )}

            <div className="soft-auth-actions">
              {mode === "login" && (
                <button type="button" className="soft-auth-link" onClick={() => switchTo("recover")}>
                  {tr("Forgot password?")}
                </button>
              )}
              <button type="submit" className="soft-primary soft-btn soft-auth-submit" disabled={!ready || busy}>
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                {mode === "login" ? tr("Login") : mode === "register" ? tr("Sign up") : tr("Send reset link")}
              </button>
            </div>
          </form>

          {googleId && mode !== "recover" && (
            <div className="soft-auth-google">
              <span className="soft-auth-divider">
                <span>{tr("or")}</span>
              </span>
              <div ref={googleRef} className="flex justify-center" />
            </div>
          )}

          <p className="soft-auth-switch">
            {mode === "login" ? (
              <>
                {tr("No account yet?")}{" "}
                <button type="button" onClick={() => switchTo("register")}>
                  {tr("Sign up")}
                </button>
              </>
            ) : (
              <>
                {mode === "register" ? tr("Already have an account?") : tr("Remembered your password?")}{" "}
                <button type="button" onClick={() => switchTo("login")}>
                  {tr("Login")}
                </button>
              </>
            )}
          </p>
        </div>
      </div>
    </div>,
    document.body
  );
};
