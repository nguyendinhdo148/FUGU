import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Spinner } from "@/component/admin/ui";

/** Sends visitors who are not signed in to /login, then brings them back here afterwards. */
export const RequireLogin = ({ children }) => {
  const { user, status } = useAuth();
  const location = useLocation();

  if (status === "loading") return <Spinner className="min-h-screen" />;
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  return children;
};
