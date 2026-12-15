/** URL of the Christmas sign-in page (static, fe/public/auth). `next` = where to return after signing in. */
export const authUrl = (mode = "login", next) =>
  `/auth/index.html?mode=${mode}${next ? `&next=${encodeURIComponent(next)}` : ""}`;
