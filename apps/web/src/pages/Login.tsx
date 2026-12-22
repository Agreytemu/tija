import { useState, type FormEvent } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import AuthLayout from "../components/AuthLayout";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { navigate } from "../routing";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("");
    setLoading(true);
    try {
      const response = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setStatus(payload?.error?.message ?? "Unable to sign in. Check your email and password.");
        return;
      }
      localStorage.setItem("tija.accessToken", payload.data.accessToken);
      window.dispatchEvent(new Event("tija:auth-changed"));
      try {
        const businessResponse = await fetch("/api/v1/businesses/current", {
          headers: { Authorization: `Bearer ${payload.data.accessToken}` },
        });
        if (businessResponse.ok) {
          const businessPayload = await businessResponse.json();
          localStorage.setItem("tija.businessId", businessPayload.data.business.id);
          navigate("/dashboard");
          return;
        }
      } catch {
        // Fall through to business setup.
      }
      navigate("/business/setup");
    } catch {
      setStatus("The TIJA API is unavailable. Make sure the server is running.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      heading="Take control of your business."
      description="Track sales, stock, debts, and expenses in one secure system built around real daily operations."
      title="Sign in to your account"
      subtitle="Enter your details to continue."
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="form-field">
          <Label htmlFor="login-email">Email</Label>
          <Input id="login-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" placeholder="name@business.com" required />
        </div>
        <div className="form-field">
          <Label htmlFor="login-password">Password</Label>
          <div className="password-field">
            <Input
              id="login-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              placeholder="Enter your password"
              required
            />
            <button type="button" className="password-toggle" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((v) => !v)}>
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>
        <div className="auth-inline-actions">
          <a href="/forgot-password" onClick={(event) => { event.preventDefault(); navigate("/forgot-password"); }}>Forgot password?</a>
          <a href="/magic-link" onClick={(event) => { event.preventDefault(); navigate("/magic-link"); }}>Sign in with email link</a>
        </div>
        <Button type="submit" disabled={loading} className="w-full">
          {loading && <Loader2 size={16} className="animate-spin" />}
          {loading ? "Signing in..." : "Sign in"}
        </Button>
      </form>
      {status && <p className="auth-error" role="alert">{status}</p>}
      <p className="auth-switch">Don't have an account? <a href="/register" onClick={(event) => { event.preventDefault(); navigate("/register"); }}>Create account</a></p>
    </AuthLayout>
  );
}
