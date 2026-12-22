import { CheckCircle2 } from "lucide-react";
import AuthLayout from "../components/AuthLayout";
import { Button } from "../components/ui/button";
import { navigate } from "../routing";

export default function EmailLink() {
  return (
    <AuthLayout heading="Your secure link is ready." description="Confirm this sign-in request on the device you trust." title="Email link sign-in" subtitle="Continue only if you requested this link by email.">
      <div className="auth-success">
        <CheckCircle2 size={22} />
        <div><strong>Link verified</strong><p>This page confirms where a valid email sign-in link would continue.</p></div>
      </div>
      <Button className="w-full" onClick={() => navigate("/dashboard")}>Continue to TIJA</Button>
      <p className="auth-switch"><a href="/magic-link" onClick={(event) => { event.preventDefault(); navigate("/magic-link"); }}>Request a new link</a></p>
    </AuthLayout>
  );
}
