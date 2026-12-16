import { tr } from "@/lib/i18n";

// All requests go to "/api" on the same origin: Vite proxies it in dev and a
// Vercel rewrite forwards it to the backend in production (keeps the auth cookie first-party).
const BASE = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(status, message, details) {
    super(tr(message)); // ready to show; `raw` is the server's own text
    this.raw = message;
    this.status = status;
    this.details = details;
  }
}

export async function api(path, { method = "GET", body, signal } = {}) {
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;
  const res = await fetch(`${BASE}${path}`, {
    method,
    credentials: "include",
    signal,
    headers: body && !isForm ? { "Content-Type": "application/json" } : undefined,
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    /* empty or non-JSON body */
  }

  if (!res.ok) {
    const firstIssue = data?.details?.[0]?.message;
    throw new ApiError(res.status, firstIssue || data?.message || `Request failed (${res.status})`, data?.details);
  }
  return data;
}

