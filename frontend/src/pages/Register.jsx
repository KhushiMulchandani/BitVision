import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../context/auth";
import { parseApiError } from "../utils/errors";
import AuthLayout from "../components/auth/AuthLayout";
import PasswordInput from "../components/auth/PasswordInput";

function Register() {
  const { user, register } = useAuth();
  const [form, setForm] = useState({ username: "", email: "", password: "", confirm: "" });
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const rules = [
    { ok: form.password.length >= 8, text: "At least 8 characters" },
    { ok: form.password.length > 0 && !/^\d+$/.test(form.password), text: "Not only numbers" },
    { ok: form.confirm.length > 0 && form.password === form.confirm, text: "Passwords match" },
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});
    if (form.password !== form.confirm) {
      setFieldErrors({ confirm: "Passwords do not match." });
      return;
    }
    setLoading(true);
    try {
      await register(form.username.trim(), form.email.trim(), form.password);
    } catch (err) {
      const parsed = parseApiError(err, "Registration failed.");
      setError(parsed.message);
      setFieldErrors(parsed.fields);
      setLoading(false);
    }
  };

  const textField = (key, label, type, autoComplete, placeholder) => (
    <div className="bv-auth-field">
      <label htmlFor={key}>{label}</label>
      <input id={key} type={type} autoComplete={autoComplete} placeholder={placeholder}
             className={`bv-input${fieldErrors[key] ? " has-error" : ""}`}
             value={form[key]} onChange={set(key)} required />
      {fieldErrors[key] && <div className="bv-auth-fielderr">{fieldErrors[key]}</div>}
    </div>
  );

  return (
    <AuthLayout title="Create your account" subtitle="Start with a virtual $10,000 wallet.">
      <form onSubmit={handleSubmit} noValidate>
        {error && <div className="bv-auth-error" role="alert">{error}</div>}

        {textField("username", "Username", "text", "username", "Choose a username")}
        {textField("email", "Email", "email", "email", "you@example.com")}

        <div className="bv-auth-field">
          <label htmlFor="password">Password</label>
          <PasswordInput id="password" autoComplete="new-password" placeholder="Create a password"
                         hasError={Boolean(fieldErrors.password)}
                         value={form.password} onChange={set("password")} />
          {fieldErrors.password && <div className="bv-auth-fielderr">{fieldErrors.password}</div>}
        </div>

        <div className="bv-auth-field">
          <label htmlFor="confirm">Confirm password</label>
          <PasswordInput id="confirm" autoComplete="new-password" placeholder="Repeat the password"
                         hasError={Boolean(fieldErrors.confirm)}
                         value={form.confirm} onChange={set("confirm")} />
          {fieldErrors.confirm && <div className="bv-auth-fielderr">{fieldErrors.confirm}</div>}
          <ul className="bv-auth-rules">
            {rules.map((r) => <li key={r.text} className={r.ok ? "ok" : ""}>{r.text}</li>)}
          </ul>
        </div>

        <button className="bv-auth-submit" type="submit" disabled={loading}>
          {loading ? "Creating account…" : "Sign up"}
        </button>
        <p className="bv-auth-alt">Already registered? <Link to="/login">Log in</Link></p>
      </form>
    </AuthLayout>
  );
}

export default Register;