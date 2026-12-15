import { useState } from "react";

/** A user's photo, or the first letter of their name when there is none (or it fails to load). */
export const UserAvatar = ({ user, className }) => {
  const [broken, setBroken] = useState(null); // the URL that failed
  const initial = (user?.name || "?").trim().charAt(0).toUpperCase();
  const src = user?.avatar;
  if (src && broken !== src) return <img src={src} alt="" className={className} onError={() => setBroken(src)} />;
  return initial;
};
