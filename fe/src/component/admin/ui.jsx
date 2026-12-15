/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Loader2, X, CheckCircle2, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

/* ---------- Buttons & inputs ---------- */

const buttonVariants = {
  primary: "btn-lux !px-5 !py-2.5",
  outline:
    "inline-flex items-center justify-center gap-2 rounded-full border border-primary/30 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-foreground hover:bg-primary/10 transition-colors",
  ghost:
    "inline-flex items-center justify-center gap-2 rounded-full px-3 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors",
  danger:
    "inline-flex items-center justify-center gap-2 rounded-full bg-red-600 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-white hover:bg-red-700 transition-colors",
};

export const Button = ({ variant = "primary", loading, className, children, disabled, ...props }) => (
  <button
    className={cn("ui-btn", `ui-btn-${variant}`, buttonVariants[variant], "disabled:opacity-50 disabled:pointer-events-none", className)}
    disabled={disabled || loading}
    {...props}
  >
    {loading && <Loader2 className="h-4 w-4 animate-spin" />}
    {children}
  </button>
);

export const IconButton = ({ className, label, children, ...props }) => (
  <button
    aria-label={label}
    title={label}
    className={cn(
      "ui-icon-btn inline-flex h-9 w-9 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary disabled:opacity-40 disabled:pointer-events-none",
      className
    )}
    {...props}
  >
    {children}
  </button>
);

const inputClass =
  "ui-field w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/60 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";

export const Input = ({ className, ...props }) => <input className={cn(inputClass, className)} {...props} />;
export const Textarea = ({ className, ...props }) => (
  <textarea className={cn(inputClass, "min-h-[120px] leading-relaxed", className)} {...props} />
);
export const Select = ({ className, children, ...props }) => (
  <select className={cn(inputClass, "appearance-none", className)} {...props}>
    {children}
  </select>
);

export const Field = ({ label, hint, children, className }) => (
  <label className={cn("block text-left", className)}>
    <span className="ui-label mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
      {label}
    </span>
    {children}
    {hint && <span className="mt-1 block text-xs text-muted-foreground">{hint}</span>}
  </label>
);

export const Toggle = ({ checked, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={() => onChange(!checked)}
    className="inline-flex items-center gap-2 text-sm text-foreground"
  >
    <span
      className={cn(
        "ui-toggle-track relative block h-6 w-11 shrink-0 rounded-full transition-colors",
        checked ? "bg-primary" : "bg-border"
      )}
    >
      <span
        className={cn(
          "ui-toggle-knob absolute left-0 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform",
          checked ? "translate-x-[22px]" : "translate-x-0.5"
        )}
      />
    </span>
    {label}
  </button>
);

export const Badge = ({ tone = "neutral", children }) => {
  const tones = {
    neutral: "bg-secondary text-secondary-foreground",
    gold: "bg-primary/15 text-primary",
    green: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
    red: "bg-red-500/15 text-red-700 dark:text-red-400",
  };
  return (
    <span className={cn("ui-badge", `ui-badge-${tone}`, "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold", tones[tone])}>
      {children}
    </span>
  );
};

export const Spinner = ({ className }) => (
  <div className={cn("flex items-center justify-center py-16 text-primary", className)}>
    <Loader2 className="h-7 w-7 animate-spin" />
  </div>
);

export const Card = ({ className, children }) => (
  <div className={cn("admin-card soft-raised rounded-3xl p-5 md:p-6 text-left", className)}>
    {children}
  </div>
);

export const PageHeader = ({ title, description, actions }) => (
  <div className="ui-page-head mb-6 md:mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between text-left">
    <div>
      <h1 className="font-serif text-3xl md:text-4xl font-semibold text-foreground">{title}</h1>
      {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
    </div>
    {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
  </div>
);

export const ErrorText = ({ children }) =>
  children ? (
    <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-700 dark:text-red-400 text-left">
      {children}
    </p>
  ) : null;

/* ---------- Modal ---------- */

export const Modal = ({ open, onClose, title, children, footer, size = "md" }) => {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="ui-modal-backdrop fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(e) => e.stopPropagation()}
        className={cn(
          "ui-modal w-full max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-border bg-card shadow-2xl animate-fadeIn text-left",
          size === "sm" ? "sm:max-w-md" : size === "lg" ? "sm:max-w-3xl" : "sm:max-w-xl"
        )}
      >
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 className="font-serif text-2xl font-semibold">{title}</h2>
          <IconButton label="Đóng" onClick={onClose}>
            <X className="h-4 w-4" />
          </IconButton>
        </div>
        <div className="px-6 py-5 space-y-4">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-border px-6 py-4">{footer}</div>}
      </div>
    </div>
  );
};

export const ConfirmModal = ({ open, onClose, onConfirm, title, message, confirmLabel = "Xoá", loading }) => (
  <Modal
    open={open}
    onClose={onClose}
    title={title}
    size="sm"
    footer={
      <>
        <Button variant="ghost" onClick={onClose}>
          Huỷ
        </Button>
        <Button variant="danger" onClick={onConfirm} loading={loading}>
          {confirmLabel}
        </Button>
      </>
    }
  >
    <p className="text-sm text-muted-foreground">{message}</p>
  </Modal>
);

/* ---------- Toasts ---------- */

const ToastContext = createContext(() => {});

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const toast = useCallback((message, tone = "success") => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, message, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="fixed bottom-4 right-4 z-[200] flex flex-col gap-2" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="ui-toast flex items-center gap-2 rounded-2xl border border-border bg-card px-4 py-3 text-sm shadow-xl animate-fadeIn"
          >
            {t.tone === "error" ? (
              <AlertCircle className="h-4 w-4 text-red-500" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            )}
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => useContext(ToastContext);
