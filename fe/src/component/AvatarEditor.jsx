import { tr } from "@/lib/i18n";
import { useRef, useState } from "react";
import { Camera, Loader2, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import { UserAvatar } from "./UserAvatar";
import { useAuth } from "@/context/AuthContext";

const MAX_BYTES = 3 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

/** Profile photo with "change" / "remove" (POST/DELETE /api/auth/me/avatar). Used in Settings and the admin account page. */
export const AvatarEditor = () => {
  const { user, setUser } = useAuth();
  const fileRef = useRef(null);
  const [busy, setBusy] = useState(null); // "upload" | "remove"
  const [error, setError] = useState("");

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!TYPES.includes(file.type)) return setError(tr("Please choose a JPG, PNG or WebP image."));
    if (file.size > MAX_BYTES) return setError(tr("The photo must be 3 MB or smaller."));
    setError("");
    setBusy("upload");
    try {
      const body = new FormData();
      body.append("avatar", file);
      const data = await api("/auth/me/avatar", { method: "POST", body });
      setUser((u) => ({ ...u, ...data.user }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(null);
    }
  };

  const remove = async () => {
    setError("");
    setBusy("remove");
    try {
      const data = await api("/auth/me/avatar", { method: "DELETE" });
      setUser((u) => ({ ...u, ...data.user }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="savatar">
      <button type="button" className="savatar-photo soft-raised" onClick={() => fileRef.current?.click()} disabled={Boolean(busy)} aria-label={tr("Change profile photo")}>
        <span className="savatar-face">
          <UserAvatar user={user} />
        </span>
        <span className="savatar-badge soft-primary">{busy === "upload" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Camera className="h-3.5 w-3.5" />}</span>
      </button>
      <div className="savatar-copy">
        <p className="savatar-title">{tr("Profile photo")}</p>
        <p className="savatar-hint">{tr("JPG, PNG or WebP · up to 3 MB")}</p>
        <div className="savatar-actions">
          <button type="button" className="savatar-btn soft-primary soft-btn" onClick={() => fileRef.current?.click()} disabled={Boolean(busy)}>
            <Camera className="h-4 w-4" /> {user?.avatar ? tr("Change photo") : tr("Upload photo")}
          </button>
          {user?.avatar && (
            <button type="button" className="savatar-btn soft-raised-sm soft-btn" onClick={remove} disabled={Boolean(busy)}>
              {busy === "remove" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />} {tr("Remove")}
            </button>
          )}
        </div>
        {error && <p className="savatar-error">{error}</p>}
      </div>
      <input ref={fileRef} type="file" accept={TYPES.join(",")} hidden onChange={onFile} />
    </div>
  );
};
