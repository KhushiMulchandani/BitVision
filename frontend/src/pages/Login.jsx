import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/auth";
import { parseApiError } from "../utils/errors";
import AuthLayout from "../components/auth/AuthLayout";
import PasswordInput from "../components/auth/PasswordInput";

function Login() {
  const { user, login } = useAuth();
  const location = useLocation();
  const from = location.state?.from?.pathname || "/dashboard";

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to={from} replace />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(username.trim(), password);
    } catch (err) {
      setError(parseApiError(err, "Login failed.").message);
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to use paper trading.">
      <form onSubmit={handleSubmit}>
        {error && <div className="bv-auth-error" role="alert">{error}</div>}

        <div className="bv-auth-field">
          <label htmlFor="username">Username</label>
          <input id="username" className="bv-input" autoComplete="username" autoFocus
                 placeholder="Your username (not your email)"
                 value={username} onChange={(e) => setUsername(e.target.value)} required />
        </div>

        <div className="bv-auth-field">
          <label htmlFor="password">Password</label>
          <PasswordInput id="password" autoComplete="current-password" placeholder="Your password"
                         value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>

        <button className="bv-auth-submit" type="submit" disabled={loading}>
          {loading ? "Logging in…" : "Log in"}
        </button>
        <p className="bv-auth-alt">New here? <Link to="/register">Create an account</Link></p>
      </form>
    </AuthLayout>
  );
}

export default Login;