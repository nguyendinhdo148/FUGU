import { Navigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

export const RequirePermission = ({ permission, children }) => {
  const { can } = useAuth();
  return can(permission) ? children : <Navigate to="/admin" replace />;
};
