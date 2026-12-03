import { useCallback, useEffect, useMemo, useState } from "react";
import API, { clearTokens, setTokens } from "../services/api";
import { AuthContext } from "./auth";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // only "loading" if there is a stored session to verify
  const [loading, setLoading] = useState(
    () => Boolean(localStorage.getItem("access_token") || localStorage.getItem("refresh_token"))
  );

  useEffect(() => {
    if (!localStorage.getItem("access_token") && !localStorage.getItem("refresh_token")) return;
    let cancelled = false;
    API.get("me/")
      .then((res) => !cancelled && setUser(res.data))
      .catch(() => clearTokens())
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  // api.js fires this when a refresh fails (session expired)
  useEffect(() => {
    const onForcedLogout = () => setUser(null);
    window.addEventListener("auth:logout", onForcedLogout);
    return () => window.removeEventListener("auth:logout", onForcedLogout);
  }, []);

  const login = useCallback(async (username, password) => {
    const { data } = await API.post("token/", { username, password });
    setTokens(data.access, data.refresh);
    const me = await API.get("me/");
    setUser(me.data);
  }, []);

  const register = useCallback(async (username, email, password) => {
    const { data } = await API.post("register/", { username, email, password });
    setTokens(data.access, data.refresh);
    setUser(data.user);
  }, []);

  const logout = useCallback(() => {
    clearTokens();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout }),
    [user, loading, login, register, logout]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}