import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { Models } from "react-native-appwrite";
import { account } from "./appwrite";

type User = Models.User<Models.Preferences>;
const Ctx = createContext<{ user: User | null; loading: boolean; refresh: () => Promise<void>; logout: () => Promise<void> }>({
  user: null, loading: true, refresh: async () => {}, logout: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const refresh = useCallback(async () => {
    try { setUser(await account.get()); } catch { setUser(null); } finally { setLoading(false); }
  }, []);
  const logout = useCallback(async () => {
    try { await account.deleteSession({ sessionId: "current" }); } catch {}
    setUser(null);
  }, []);
  useEffect(() => { refresh(); }, [refresh]);
  return <Ctx.Provider value={{ user, loading, refresh, logout }}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
