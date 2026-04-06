import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import type { AuthResponse, AuthUser, UserRole } from "@/types/api";
import { api } from "@/lib/api";

interface RoleContextType {
  role: UserRole;
  user: AuthUser | null;
  token: string | null;
  login: (auth: AuthResponse) => void;
  logout: () => void;
  refreshSession: () => Promise<void>;
  hasAccess: (allowedRoles: UserRole[]) => boolean;
  isAtLeast: (minRole: UserRole) => boolean;
}

const ROLE_HIERARCHY: UserRole[] = ["guest", "user", "creator", "moderator", "admin"];
const AUTH_KEY = "mangavault_auth";

const RoleContext = createContext<RoleContextType | undefined>(undefined);

export const RoleProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const saved = localStorage.getItem(AUTH_KEY);
      return saved ? JSON.parse(saved).user : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState<string | null>(() => {
    try {
      const saved = localStorage.getItem(AUTH_KEY);
      return saved ? JSON.parse(saved).token : null;
    } catch {
      return null;
    }
  });
  const [role, setRoleState] = useState<UserRole>(() => user?.role || "guest");

  const login = (auth: AuthResponse) => {
    setUser(auth.user);
    setToken(auth.token);
    setRoleState(auth.user.role);
    localStorage.setItem(AUTH_KEY, JSON.stringify(auth));
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    setRoleState("guest");
    localStorage.removeItem(AUTH_KEY);
  };

  const refreshSession = async () => {
    if (!token) {
      logout();
      return;
    }

    try {
      const data = await api.getMe(token);
      setUser(data.user);
      setRoleState(data.user.role);
      localStorage.setItem(AUTH_KEY, JSON.stringify({ user: data.user, token }));
    } catch {
      logout();
    }
  };

  useEffect(() => {
    if (token) {
      refreshSession();
    }
  }, []);

  const hasAccess = (allowedRoles: UserRole[]) => allowedRoles.includes(role);

  const isAtLeast = (minRole: UserRole) => {
    return ROLE_HIERARCHY.indexOf(role) >= ROLE_HIERARCHY.indexOf(minRole);
  };

  return (
    <RoleContext.Provider value={{ role, user, token, login, logout, refreshSession, hasAccess, isAtLeast }}>
      {children}
    </RoleContext.Provider>
  );
};

export const useRole = () => {
  const ctx = useContext(RoleContext);
  if (!ctx) throw new Error("useRole must be inside RoleProvider");
  return ctx;
};
