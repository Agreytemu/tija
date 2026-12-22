import { useState, type FormEvent } from "react";
import { Eye, EyeOff } from "lucide-react";
import AuthLayout from "../components/AuthLayout";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { navigate } from "../routing";

export default function ResetPassword() {
  const [password, setPassword] = useState("");
  const [repeatPassword, setRepeatPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState("");
  const rules = [
    { label: "At least 8 characters", met: password.length >= 8 },
    { label: "One uppercase letter", met: /[A-Z]/.test(password) },
    { label: "One lowercase letter", met: /[a-z]/.test(password) },
    { label: "One number", met: /\d/.test(password) },
    { label: "One symbol", met: /[^A-Za-z0-9]/.test(password) },
  ];
  const strong = rules.every((rule) => rule.met);
  const match = repeatPassword.length > 0 && password === repeatPassword;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!strong || !match) {
      setStatus("Use a strong password and make sure both entries match.");
      return;
    }
    setStatus("Your password has been reset.");
  }

  return (
    <AuthLayout heading="Choose a new password." description="Use a unique password to keep your business account protected." title="Reset password" subtitle="Enter and confirm your new password.">
      <form className="auth-form" onSubmit={submit}>
        <div className="form-field">
          <Label htmlFor="reset-password">New password</Label>
          <div className="password-field">
            <Input id="reset-password" type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" placeholder="Create a strong password" required />
            <button type="button" className="password-toggle" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((v) => !v)}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button>
          </div>
          <div className="password-rules" aria-live="polite">
            {rules.map((rule) => (
              <span className={rule.met ? "met" : ""} key={rule.label}>{rule.met ? "✓" : "○"} {rule.label}</span>
            ))}
          </div>
        </div>
        <div className="form-field">
          <Label htmlFor="reset-repeat">Repeat new password</Label>
          <Input id="reset-repeat" type={showPassword ? "text" : "password"} value={repeatPassword} onChange={(event) => setRepeatPassword(event.target.value)} autoComplete="new-password" required />
          {repeatPassword && (
            <span className={`repeat-status ${match ? "met" : "not-met"}`}>
              {match ? "Passwords match" : "Passwords do not match"}
            </span>
          )}
        </div>
        <Button type="submit" className="w-full" disabled={!strong || !match}>Reset password</Button>
      </form>
      {status && <p className={status.startsWith("Your password") ? "auth-success-text" : "auth-error"} role="status">{status}</p>}
      <p className="auth-switch"><a href="/login" onClick={(event) => { event.preventDefault(); navigate("/login"); }}>Return to sign in</a></p>
    </AuthLayout>
  );
}
