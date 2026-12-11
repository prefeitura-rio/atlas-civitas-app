import { createContext, useContext } from "react";
import type { AuthUser } from "./auth";

export type AuthCtx = {
  isAuthed: boolean;
  loading: boolean;
  accessToken: string | null;
  user: AuthUser | null;
  organizationId: string | null;
  organizationName: string | null;
  featureCodes: string[];
  hasFeature: (code: string) => boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  reloadCurrentUser: () => Promise<AuthUser | null>;
};

export const AuthContext = createContext<AuthCtx | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth precisa estar dentro de <AuthProvider>");
  return ctx;
}
