import type { ReactNode } from "react";
import { CheckCircle2 } from "lucide-react";
import { navigate } from "../routing";
import BrandLogo, { BrandMark } from "./BrandLogo";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import SiteFooter from "./SiteFooter";
import { Button } from "./ui/button";

type Props = {
  heading?: string;
  description?: string;
  title: string;
  subtitle: string;
  children: ReactNode;
  single?: boolean;
};

export default function AuthLayout({ heading, description, title, subtitle, children, single }: Props) {
  return (
    <div className="auth-page">
      <header className="landing-nav auth-nav">
        <button className="landing-brand" onClick={() => navigate("/")} aria-label="TIJA home">
          <BrandLogo surface="onLight" size="md" />
        </button>
        <div className="landing-nav-actions">
          <Button variant="ghost" size="sm" onClick={() => navigate("/login")}>Sign in</Button>
          <Button size="sm" onClick={() => navigate("/register")}>Create account</Button>
        </div>
      </header>
      <main className="auth-main">
        <div className={`auth-shell${single ? " single" : ""}`}>
          {!single && (
            <div className="auth-aside">
              <h1>{heading}</h1>
              <p>{description}</p>
              <ul>
                <li><CheckCircle2 size={17} /> Sales, stock, and debts in one place</li>
                <li><CheckCircle2 size={17} /> Real business records and reports</li>
                <li><CheckCircle2 size={17} /> Safe role-based access</li>
              </ul>
            </div>
          )}
          <Card className="auth-card">
            <CardHeader className="auth-card-header">
              <div className="auth-card-brand">
                <BrandMark size="sm" />
                <span className="auth-kicker">TIJA</span>
              </div>
              <CardTitle>{title}</CardTitle>
              <p className="auth-sub">{subtitle}</p>
            </CardHeader>
            <CardContent className="auth-card-body">{children}</CardContent>
          </Card>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
