import { ShieldCheck } from "lucide-react";
import BrandLogo from "./BrandLogo";
import { navigate } from "../routing";
import SocialCard from "./SocialCard";

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="landing-container site-footer-main">
        <div className="site-footer-brand-col">
          <button className="site-footer-brand" onClick={() => navigate("/")} aria-label="TIJA home">
            <BrandLogo surface="onDark" size="sm" />
          </button>
          <p className="site-footer-tagline">Business control, made clear.</p>
          <p className="site-footer-about">A single workspace for sales, stock, customers, debts, expenses, purchases, and reports.</p>
          <span className="site-footer-accent" aria-hidden="true" />
        </div>
        <div className="site-footer-col">
          <h3>Product</h3>
          <ul>
            <li><a href="/#modules" onClick={(event) => { event.preventDefault(); navigate("/"); window.setTimeout(() => document.querySelector("#modules")?.scrollIntoView(), 0); }}>Features</a></li>
            <li><button onClick={() => navigate("/register")}>Get started</button></li>
          </ul>
        </div>
        <div className="site-footer-col">
          <h3>Account</h3>
          <ul>
            <li><button onClick={() => navigate("/login")}>Sign in</button></li>
            <li><button onClick={() => navigate("/register")}>Create account</button></li>
          </ul>
        </div>
        <div className="site-footer-col">
          <h3>Trust</h3>
          <ul className="site-footer-trust">
            <li><ShieldCheck size={15} /> Secure access</li>
            <li><ShieldCheck size={15} /> Role controls</li>
          </ul>
        </div>
      </div>
      <div className="landing-container site-footer-social-row">
        <div>
          <span>Stay connected</span>
          <strong>Follow TIJA</strong>
        </div>
        <SocialCard />
      </div>
      <div className="landing-container site-footer-bottom">
        <span>© {new Date().getFullYear()} TIJA. All rights reserved.</span>
        <div className="footer-meta"><span>Built for growing businesses</span></div>
      </div>
    </footer>
  );
}
