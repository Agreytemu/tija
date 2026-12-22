import { useState, type FormEvent } from "react";
import { ArrowLeft, Mail } from "lucide-react";
import AuthLayout from "../components/AuthLayout";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { navigate } from "../routing";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSent(true);
  }

  return (
    <AuthLayout heading="Reset access securely." description="We'll help you regain access to your TIJA account without interrupting your business records." title="Forgot your password?" subtitle="Enter your email and we'll prepare reset instructions.">
      {sent ? (
        <div className="auth-success" role="status">
          <Mail size={22} />
          <div><strong>Check your inbox</strong><p>If an account exists for {email}, password-reset instructions will be sent.</p></div>
        </div>
      ) : (
        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="form-field">
            <Label htmlFor="forgot-email">Email</Label>
            <Input id="forgot-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required />
          </div>
          <Button type="submit" className="w-full">Send reset instructions</Button>
        </form>
      )}
      <p className="auth-switch"><a href="/login" onClick={(event) => { event.preventDefault(); navigate("/login"); }}><ArrowLeft size={14} /> Back to sign in</a></p>
    </AuthLayout>
  );
}
