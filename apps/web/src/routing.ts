export type AppRoute =
  | "landing"
  | "dashboard"
  | "login"
  | "register"
  | "forgotPassword"
  | "resetPassword"
  | "magicLink"
  | "emailLink"
  | "businessSetup"
  | "products"
  | "sales"
  | "purchases"
  | "customers"
  | "debts"
  | "expenses"
  | "stock"
  | "reports"
  | "settings"
  | "staff";

const paths: Record<string, AppRoute> = {
  "/": "landing",
  "/login": "login",
  "/register": "register",
  "/forgot-password": "forgotPassword",
  "/reset-password": "resetPassword",
  "/magic-link": "magicLink",
  "/email-link": "emailLink",
  "/business/setup": "businessSetup",
  "/dashboard": "dashboard",
  "/products": "products",
  "/sales": "sales",
  "/purchases": "purchases",
  "/customers": "customers",
  "/debts": "debts",
  "/expenses": "expenses",
  "/stock": "stock",
  "/reports": "reports",
  "/settings": "settings",
  "/staff": "staff",
};

export const protectedRoutes: AppRoute[] = [
  "dashboard",
  "businessSetup",
  "products",
  "sales",
  "purchases",
  "customers",
  "debts",
  "expenses",
  "stock",
  "reports",
  "settings",
  "staff",
];

export function isProtectedRoute(route: AppRoute) {
  return protectedRoutes.includes(route);
}

export function getRoute(): AppRoute {
  const path = window.location.pathname.split("?")[0].replace(/\/+$/, "") || "/";
  if (path === "/login" || window.location.hash === "#login") return "login";
  if (path === "/register" || window.location.hash === "#register") return "register";
  if (path === "/forgot-password" || window.location.hash === "#forgot-password") return "forgotPassword";
  if (path === "/reset-password" || window.location.hash === "#reset-password") return "resetPassword";
  if (path === "/magic-link" || window.location.hash === "#magic-link") return "magicLink";
  if (path === "/email-link" || window.location.hash === "#email-link") return "emailLink";
  if (path === "/business/setup" || window.location.hash === "#business/setup") return "businessSetup";
  return paths[path] ?? "landing";
}

export function navigate(path: string) {
  window.dispatchEvent(new Event("tija-route-loading"));
  window.history.pushState({}, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

export function isAuthed() {
  return Boolean(localStorage.getItem("tija.accessToken"));
}
