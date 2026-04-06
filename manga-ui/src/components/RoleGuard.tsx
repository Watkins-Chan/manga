import { Navigate } from "react-router-dom";
import { useRole } from "@/contexts/RoleContext";
import type { UserRole } from "@/types/api";

interface Props {
  allowedRoles: UserRole[];
  children: React.ReactNode;
  fallback?: string;
}

export const RoleGuard = ({ allowedRoles, children, fallback = "/" }: Props) => {
  const { hasAccess } = useRole();
  if (!hasAccess(allowedRoles)) return <Navigate to={fallback} replace />;
  return <>{children}</>;
};
