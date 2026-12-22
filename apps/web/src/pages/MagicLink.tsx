import { useState, type FormEvent } from "react";
import { Mail } from "lucide-react";
import AuthLayout from "../components/AuthLayout";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { navigate } from "../routing";

export default function MagicLink() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSent(true);
  }

  return (
    <AuthLayout heading="One click. Secure sign-in." description="Passwordless email links let you access TIJA quickly while keeping account access protected." title="Sign in with email link" subtitle="We'll send a secure sign-in link to your inbox.">
      {sent ? (
        <div className="auth-success" role="status">
          <Mail size={22} />
          <div><strong>Email link requested</strong><p>Check {email} for a secure sign-in link. It may take a moment to arrive.</p></div>
        </div>
      ) : (
        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="form-field">
            <Label htmlFor="magic-email">Email</Label>
            <Input id="magic-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required />
          </div>
          <Button type="submit" className="w-full">Send sign-in link</Button>
        </form>
      )}
      <p className="auth-switch"><a href="/login" onClick={(event) => { event.preventDefault(); navigate("/login"); }}>Sign in with password instead</a></p>
    </AuthLayout>
  );
}
