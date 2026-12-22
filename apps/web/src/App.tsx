import { useEffect, useState } from "react";
import Dashboard from "./pages/Dashboard";
import Debts from "./pages/Debts";
import Expenses from "./pages/Expenses";
import Customers from "./pages/Customers";
import BusinessSetup from "./pages/BusinessSetup";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Products from "./pages/Products";
import Purchases from "./pages/Purchases";
import Sales from "./pages/Sales";
import Stock from "./pages/Stock";
import Reports from "./pages/Reports";
import Settings from "./pages/Settings";
import Staff from "./pages/Staff";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import MagicLink from "./pages/MagicLink";
import EmailLink from "./pages/EmailLink";
import { getRoute, isProtectedRoute, navigate, type AppRoute } from "./routing";
import { SquareLoader } from "./components/PlatformLoader";

const publicOnly: AppRoute[] = ["login", "register", "forgotPassword", "resetPassword", "magicLink", "emailLink"];

export default function App() {
  const [route, setRoute] = useState<AppRoute>(getRoute);
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);

  async function verifySession() {
    const token = localStorage.getItem("tija.accessToken");
    if (!token) {
      setAuthenticated(false);
      setAuthChecked(true);
      return;
    }
    try {
      const response = await fetch("/api/v1/auth/status", { headers: { Authorization: `Bearer ${token}` } });
      if (!response.ok) throw new Error("Invalid session");
      setAuthenticated(true);
    } catch {
      localStorage.removeItem("tija.accessToken");
      localStorage.removeItem("tija.businessId");
      setAuthenticated(false);
    } finally {
      setAuthChecked(true);
    }
  }

  useEffect(() => {
    const updateRoute = () => setRoute(getRoute());
    window.addEventListener("popstate", updateRoute);
    window.addEventListener("hashchange", updateRoute);
    window.addEventListener("tija:auth-invalid", invalidate);
    window.addEventListener("tija:auth-changed", authChanged);
    void verifySession();
    return () => {
      window.removeEventListener("popstate", updateRoute);
      window.removeEventListener("hashchange", updateRoute);
      window.removeEventListener("tija:auth-invalid", invalidate);
      window.removeEventListener("tija:auth-changed", authChanged);
    };
  }, []);

  function authChanged() {
    setAuthChecked(false);
    void verifySession();
  }

  function invalidate() {
    localStorage.removeItem("tija.accessToken");
    localStorage.removeItem("tija.businessId");
    setAuthenticated(false);
    setAuthChecked(true);
    navigate("/login");
  }

  useEffect(() => {
    if (!authChecked) return;
    if (!authenticated && isProtectedRoute(route)) {
      sessionStorage.setItem("tija.returnTo", window.location.pathname);
      navigate("/login");
      return;
    }
    if (authenticated && publicOnly.includes(route)) {
      navigate("/dashboard");
    }
  }, [route, authenticated, authChecked]);

  if (!authChecked) return <div className="auth-loading"><SquareLoader label="Verifying session" /></div>;
  if (!authenticated && isProtectedRoute(route)) return <div className="auth-loading"><SquareLoader label="Redirecting" /></div>;
  if (authenticated && publicOnly.includes(route)) return <Dashboard />;

  if (route === "login") return <Login />;
  if (route === "register") return <Register />;
  if (route === "forgotPassword") return <ForgotPassword />;
  if (route === "resetPassword") return <ResetPassword />;
  if (route === "magicLink") return <MagicLink />;
  if (route === "emailLink") return <EmailLink />;
  if (route === "businessSetup") return <BusinessSetup />;
  if (route === "dashboard") return <Dashboard />;
  if (route === "sales") return <Sales />;
  if (route === "products") return <Products />;
  if (route === "purchases") return <Purchases />;
  if (route === "customers") return <Customers />;
  if (route === "debts") return <Debts />;
  if (route === "expenses") return <Expenses />;
  if (route === "stock") return <Stock />;
  if (route === "reports") return <Reports />;
  if (route === "settings") return <Settings />;
  if (route === "staff") return <Staff />;
  return <Landing />;
}
