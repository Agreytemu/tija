import { ArrowRight, BarChart3, Boxes, ReceiptText, ShieldCheck, ShoppingCart, Users, WalletCards } from "lucide-react";
import BrandLogo, { BrandMark } from "../components/BrandLogo";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import FeatureCard from "../components/ui/feature-card";
import { isAuthed, navigate } from "../routing";
import SiteFooter from "../components/SiteFooter";

const features = [
  { icon: ShoppingCart, title: "Sales & POS", text: "Record sales quickly, select payment methods, and keep every payment organized." },
  { icon: Boxes, title: "Products & Stock", text: "Manage products, prices, low-stock levels, and every inventory movement." },
  { icon: ReceiptText, title: "Purchases", text: "Track supplier purchases and incoming stock in one place." },
  { icon: Users, title: "Customers", text: "Keep customer records and review sales and payment history." },
  { icon: WalletCards, title: "Debts & Expenses", text: "Manage customer debts, incoming payments, and operating expenses." },
  { icon: BarChart3, title: "Reports", text: "View sales, profit, debts, and business status from real data." },
];

export default function Landing() {
  const authed = isAuthed();
  const primaryHref = authed ? "/dashboard" : "/register";

  return (
    <div className="landing">
      <header className="landing-nav">
        <button className="landing-brand" onClick={() => navigate("/")} aria-label="TIJA home">
          <BrandLogo surface="onLight" size="md" />
        </button>
        <nav aria-label="Primary navigation">
          <a href="#modules">Features</a>
          <a href="#workflow">How it works</a>
          <a href="#security">Security</a>
        </nav>
        <div className="landing-nav-actions">
          {authed ? (
            <Button onClick={() => navigate("/dashboard")}>Open Dashboard <ArrowRight size={15} /></Button>
          ) : (
            <>
              <Button variant="ghost" className="btn-ghost-sm" onClick={() => navigate("/login")}>Sign in</Button>
              <Button onClick={() => navigate("/register")}>Get started <ArrowRight size={15} /></Button>
            </>
          )}
        </div>
      </header>

      <main>
        <section className="landing-container hero" id="top">
          <div className="hero-copy">
            <Badge variant="lime" className="hero-kicker"><span className="hero-kicker-dot" aria-hidden="true" />BUSINESS MANAGEMENT PLATFORM</Badge>
            <h1>Your Business. <span className="hero-accent">Your Control.</span></h1>
            <p className="hero-lead">TIJA brings sales, products, stock, customers, debts, purchases, expenses, and reports into one clear system built for everyday business operations.</p>
            <div className="hero-actions">
              <Button size="lg" onClick={() => navigate(primaryHref)}>{authed ? "Open Dashboard" : "Start using TIJA"} <ArrowRight size={16} /></Button>
              {!authed && <Button size="lg" variant="outline" onClick={() => navigate("/login")}>Sign in to your account</Button>}
            </div>
            <div className="hero-proof"><ShieldCheck size={16} /><span>Built for growing small and medium businesses.</span></div>
          </div>
          <div className="hero-showcase" aria-label="TIJA dashboard preview">
            <div className="hero-showcase-glow" aria-hidden="true" />
            <div className="hero-showcase-head"><BrandLogo surface="onDark" size="sm" /><Badge className="hero-showcase-badge">One system</Badge></div>
            <div className="hero-showcase-emblem"><BrandMark size="lg" /><div><span>YOUR BUSINESS</span><strong>Everyday control</strong></div></div>
            <div className="hero-showcase-list">
              <div className="hero-showcase-row"><span className="step">01</span><div><strong>Set up products</strong><span>Add categories, units, and prices.</span></div></div>
              <div className="hero-showcase-row"><span className="step">02</span><div><strong>Record sales</strong><span>Choose products, quantity, and payment.</span></div></div>
              <div className="hero-showcase-row"><span className="step">03</span><div><strong>Track stock and debts</strong><span>See low stock and customer balances.</span></div></div>
              <div className="hero-showcase-row"><span className="step">04</span><div><strong>Review reports</strong><span>Make decisions from real business data.</span></div></div>
            </div>
            <div className="hero-showcase-foot">Information based on real business records.</div>
          </div>
        </section>

        <section className="section section-muted" id="modules">
          <div className="landing-container">
            <div className="section-head"><span>Core modules</span><h2>Everything important for your business, together.</h2><p>One connected workspace for sales, stock, money, customers, and reports.</p></div>
            <div className="feature-cards">
              {features.map(({ icon: Icon, title, text }) => (
                <FeatureCard icon={<Icon size={20} />} title={title} key={title}>{text}</FeatureCard>
              ))}
            </div>
          </div>
        </section>

        <section className="section" id="workflow">
          <div className="landing-container trust-grid">
            <div><span className="section-eyebrow">HOW IT WORKS</span><h2>From shelf to reliable report.</h2><p>Set up products, record daily transactions, and review the performance of your business in one source of truth.</p></div>
            <div className="trust-list">
              <div><strong>1. Set up products</strong><span>Add inventory, units, and pricing.</span></div>
              <div><strong>2. Record transactions</strong><span>Capture sales, purchases, and expenses.</span></div>
              <div><strong>3. Review insights</strong><span>Track stock, debts, sales, and profit.</span></div>
            </div>
          </div>
        </section>

        <section className="section" id="security">
          <div className="landing-container trust-grid">
            <div><span className="section-eyebrow">SECURITY & CONTROL</span><div className="trust-icon"><ShieldCheck size={28} /></div><h2>Your data stays isolated and controlled.</h2><p>Business records and roles are checked by the backend, while teams receive only the access they need.</p></div>
            <div className="trust-list"><div><strong>Role-based access</strong><span>Owner, manager, cashier, and accountant roles.</span></div><div><strong>Audit records</strong><span>Important actions remain traceable.</span></div></div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
