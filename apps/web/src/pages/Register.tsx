import { useState, type FormEvent } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import AuthLayout from "../components/AuthLayout";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { navigate } from "../routing";

export default function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [repeatPassword, setRepeatPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);

  const rules = [
    { label: "At least 8 characters", met: password.length >= 8 },
    { label: "One uppercase letter", met: /[A-Z]/.test(password) },
    { label: "One lowercase letter", met: /[a-z]/.test(password) },
    { label: "One number", met: /\d/.test(password) },
    { label: "One symbol", met: /[^A-Za-z0-9]/.test(password) },
  ];
  const passwordStrong = rules.every((rule) => rule.met);
  const passwordsMatch = repeatPassword.length > 0 && password === repeatPassword;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!passwordStrong) {
      setStatus("Your password does not meet all strong-password requirements.");
      return;
    }
    if (!passwordsMatch) {
      setStatus("Passwords do not match.");
      return;
    }
    setStatus("");
    setLoading(true);
    try {
      const response = await fetch("/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setStatus(payload?.error?.message ?? "Registration failed.");
        return;
      }
      navigate("/login");
    } catch {
      setStatus("The TIJA API is unavailable. Make sure the server is running.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      heading="Start managing your business today."
      description="Create an account, set up your business, and start recording sales and stock."
      title="Create an account"
      subtitle="It takes less than a minute."
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="form-field">
          <Label htmlFor="register-name">Full name</Label>
          <Input id="register-name" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" minLength={2} placeholder="Your name" required />
        </div>
        <div className="form-field">
          <Label htmlFor="register-email">Email</Label>
          <Input id="register-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" placeholder="name@business.com" required />
        </div>
        <div className="form-field">
          <Label htmlFor="register-password">Password</Label>
          <div className="password-field">
            <Input
              id="register-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="new-password"
              minLength={8}
              placeholder="At least 8 characters"
              required
            />
            <button type="button" className="password-toggle" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((v) => !v)}>
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          <div className="password-rules" aria-live="polite">
            {rules.map((rule) => (
              <span className={rule.met ? "met" : ""} key={rule.label}>{rule.met ? "✓" : "○"} {rule.label}</span>
            ))}
          </div>
        </div>
        <div className="form-field">
          <Label htmlFor="register-repeat-password">Repeat password</Label>
          <Input
            id="register-repeat-password"
            type={showPassword ? "text" : "password"}
            value={repeatPassword}
            onChange={(event) => setRepeatPassword(event.target.value)}
            autoComplete="new-password"
            placeholder="Repeat your password"
            required
          />
          {repeatPassword && (
            <span className={`repeat-status ${passwordsMatch ? "met" : "not-met"}`}>
              {passwordsMatch ? "Passwords match" : "Passwords do not match"}
            </span>
          )}
        </div>
        <Button type="submit" disabled={loading || !passwordStrong || !passwordsMatch} className="w-full">
          {loading && <Loader2 size={16} className="animate-spin" />}
          {loading ? "Creating account..." : "Create account"}
        </Button>
      </form>
      {status && <p className="auth-error" role="alert">{status}</p>}
      <p className="auth-switch">Already have an account? <a href="/login" onClick={(event) => { event.preventDefault(); navigate("/login"); }}>Sign in</a></p>
    </AuthLayout>
  );
}
