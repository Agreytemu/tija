import { useEffect, useState, type ReactNode } from "react";
import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  CircleDollarSign,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  MoreHorizontal,
  Package,
  ReceiptText,
  Settings,
  ShoppingCart,
  Store,
  UserCog,
  Users,
  WalletCards,
} from "lucide-react";
import { Avatar, AvatarFallback } from "./ui/avatar";
import { BrandMark } from "./BrandLogo";
import LogoutConfirmDialog from "./LogoutConfirmDialog";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarSeparator,
  SidebarTrigger,
  useSidebar,
} from "./ui/sidebar";
import { Notice } from "./Feedback";
import { api } from "../lib/api";
import { navigate } from "../routing";

type NavLink = { path: string; label: string; icon: typeof LayoutDashboard; permission?: string };

const navGroups: { label: string; links: NavLink[] }[] = [
  {
    label: "Overview",
    links: [{ path: "/dashboard", label: "Dashboard", icon: LayoutDashboard, permission: "reports.read" }],
  },
  {
    label: "Business",
    links: [
      { path: "/sales", label: "Sales & POS", icon: ShoppingCart, permission: "sales.read" },
      { path: "/products", label: "Products", icon: Package, permission: "products.read" },
      { path: "/purchases", label: "Purchases", icon: ReceiptText, permission: "purchases.read" },
      { path: "/stock", label: "Stock", icon: ArrowLeftRight, permission: "stock.read" },
    ],
  },
  {
    label: "Customers & Finance",
    links: [
      { path: "/customers", label: "Customers", icon: Users, permission: "customers.read" },
      { path: "/debts", label: "Debts", icon: WalletCards, permission: "customers.read" },
      { path: "/expenses", label: "Expenses", icon: CircleDollarSign, permission: "expenses.read" },
    ],
  },
  {
    label: "Analytics",
    links: [
      { path: "/reports", label: "Reports", icon: BarChart3, permission: "reports.read" },
      { path: "/settings", label: "Settings", icon: Settings },
    ],
  },
  {
    label: "Team",
    links: [{ path: "/staff", label: "Staff access", icon: UserCog, permission: "members.read" }],
  },
];

const allLinks = navGroups.flatMap((group) => group.links);
type Props = {
  title: string;
  subtitle: string;
  description?: string;
  current: string;
  hidePageHeader?: boolean;
  action?: ReactNode;
  children: ReactNode;
};

function initialSidebarOpen() {
  if (typeof document === "undefined") return true;
  return !/(?:^|;\s*)sidebar_state=false/.test(document.cookie);
}

function go(path: string) {
  return (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    navigate(path);
  };
}

export default function Workspace(props: Props) {
  return (
    <SidebarProvider defaultOpen={initialSidebarOpen()} className="app-provider">
      <WorkspaceShell {...props} />
    </SidebarProvider>
  );
}

function WorkspaceShell({ title, subtitle, description, current, hidePageHeader = false, action, children }: Props) {
  const { setOpen, setOpenMobile, isMobile } = useSidebar();
  const [businessName, setBusinessName] = useState("Your business");
  const [userName, setUserName] = useState("");
  const [userRole, setUserRole] = useState("");
  const [userPermissions, setUserPermissions] = useState<string[]>([]);
  const [attention, setAttention] = useState(0);
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);

  function confirmLogout() {
    setLogoutDialogOpen(false);
    localStorage.removeItem("tija.accessToken");
    localStorage.removeItem("tija.businessId");
    window.dispatchEvent(new Event("tija:auth-changed"));
    navigate("/login");
  }

  useEffect(() => {
    if (!localStorage.getItem("tija.accessToken")) {
      navigate("/login");
      return;
    }
    void api<{ business: { name: string }; user?: { name: string }; role?: string; permissions?: string[] }>("/api/v1/businesses/current")
      .then((data) => {
        setBusinessName(data.business.name);
        if (data.user?.name) setUserName(data.user.name);
        if (data.role) setUserRole(data.role);
        setUserPermissions(data.permissions ?? []);
      })
      .catch(() => undefined);
    // Real attention count from the reports endpoint (low stock + unpaid debts).
    void api<{ lowStockCount?: number }>("/api/v1/reports/dashboard")
      .then((data) => setAttention(data.lowStockCount ?? 0))
      .catch(() => undefined);
  }, []);

  const initials = userName
    ? userName.slice(0, 2).toUpperCase()
    : businessName.slice(0, 2).toUpperCase();
  const canAccessLink = (link: NavLink) => !link.permission || userPermissions.includes("*") || userPermissions.includes(link.permission);
  const sectionLinks = navGroups.find((group) => group.links.some((link) => link.path === current))?.links.filter(canAccessLink) ?? [];
  const visibleLinks = allLinks.filter(canAccessLink);

  function navigateFromSidebar(path: string) {
    if (isMobile) {
      setOpenMobile(false);
    } else {
      setOpen(false);
    }
    navigate(path);
  }

  function goFromSidebar(path: string) {
    return (event: React.MouseEvent<HTMLAnchorElement>) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      navigateFromSidebar(path);
    };
  }

  return (
    <>
      <Sidebar collapsible="icon" className="app-sidebar-shadcn">
        <SidebarHeader className="sidebar-brand-header">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                onClick={() => navigate("/dashboard")}
                tooltip="TIJA dashboard"
                className="sidebar-brand-button"
              >
                <BrandMark size="xs" seasonal={false} className="sidebar-brand-logo" />
                <span className="sidebar-brand-copy">
                  <span className="sidebar-brand-name">TIJA</span>
                  <span className="sidebar-brand-tagline">{businessName}</span>
                </span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>

        <SidebarContent className="sidebar-content">
          <SidebarGroup className="sidebar-navigation">
            <SidebarGroupLabel>Navigation</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {visibleLinks.map(({ path, label, icon: Icon }) => (
                  <SidebarMenuItem key={path}>
                    <SidebarMenuButton
                      asChild
                      isActive={path === current}
                      tooltip={label}
                      className="sidebar-nav-button"
                    >
                      <a href={path} onClick={goFromSidebar(path)} aria-current={path === current ? "page" : undefined}>
                        <Icon size={15} />
                        <span>{label}</span>
                      </a>
                    </SidebarMenuButton>
                    {path === "/stock" && attention > 0 && (
                      <SidebarMenuBadge className="sidebar-attention-badge">{attention}</SidebarMenuBadge>
                    )}
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>

        <SidebarFooter className="sidebar-footer">
          <SidebarSeparator />
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton className="sidebar-user-button" tooltip={userName || businessName}>
                <Avatar className="h-7 w-7 shrink-0">
                  <AvatarFallback className="bg-white/12 text-[11px] text-white">{initials}</AvatarFallback>
                </Avatar>
                <div className="sidebar-user-copy">
                  <span className="truncate font-medium text-white">{userName || businessName}</span>
                  <span className="truncate text-[11px] text-white/55">
                    {userRole ? userRole.toLowerCase() : "Business account"}
                  </span>
                </div>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton onClick={() => setLogoutDialogOpen(true)} tooltip="Log out" className="sidebar-logout-button">
                <LogOut size={16} />
                <span>Log out</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>

      <SidebarInset className="app-main">
        <header className="app-topbar">
          <div className="app-topbar-left">
            <SidebarTrigger className="app-sidebar-trigger" aria-label="Toggle navigation" />
            <span className="app-topbar-title">{title}</span>
          </div>
          <div className="app-topbar-actions">
            <a href="/settings" onClick={go("/settings")} className="app-business-switcher" aria-label={`Business settings for ${businessName}`} title={businessName}>
              <Store size={15} />
              <strong>{businessName}</strong>
              <ChevronDown size={13} />
            </a>
            <a href="/settings" onClick={go("/settings")} className="app-topbar-icon" aria-label="Settings" title="Settings">
              <Settings size={17} />
            </a>
            <div className="relative">
              <a href="/stock" onClick={go("/stock")} className="app-topbar-bell" aria-label="Stock alerts" title={attention > 0 ? `${attention} low-stock products` : "No alerts"}>
                <Bell size={18} />
              </a>
              {attention > 0 && (
                <span className="app-notification-count">{attention}</span>
              )}
            </div>
            <a href="/settings" onClick={go("/settings")} className="app-profile" aria-label={`Open ${userName || businessName} profile`}>
              <Avatar className="h-8 w-8">
                <AvatarFallback>{initials}</AvatarFallback>
              </Avatar>
            </a>
            <button type="button" className="app-topbar-icon app-topbar-logout" onClick={() => setLogoutDialogOpen(true)} aria-label="Log out" title="Log out">
              <LogOut size={17} />
            </button>
          </div>
        </header>

        <main className="app-content">
          {!hidePageHeader && (
            <div className="app-page-header">
              <div>
                <p>{subtitle.toUpperCase()}</p>
                <h1>{title}</h1>
                {description && <p className="page-description">{description}</p>}
              </div>
            </div>
          )}
          {sectionLinks.length > 1 && (
            <nav className="app-section-nav" aria-label="Feature sections">
              {sectionLinks.map(({ path, label, icon: Icon }) => (
                <a
                  key={path}
                  href={path}
                  onClick={go(path)}
                  className={path === current ? "is-active" : ""}
                  aria-current={path === current ? "page" : undefined}
                >
                  <Icon size={15} />
                  <span>{label}</span>
                </a>
              ))}
            </nav>
          )}
          {action && <div className="app-page-toolbar">{action}</div>}
          {children}
          <footer className="app-footer">
            <span>© {new Date().getFullYear()} · Your business. Your control.</span>
            <span>Business management system</span>
          </footer>
        </main>
      </SidebarInset>

      <nav className="app-mobile-nav" aria-label="Mobile navigation">
        {visibleLinks.slice(0, 4).map(({ path, label, icon: Icon }) => (
          <a key={path} href={path} onClick={(event) => { event.preventDefault(); setOpenMobile(false); navigate(path); }} className={`app-mobile-link${path === current ? " is-active" : ""}`} aria-current={path === current ? "page" : undefined}>
            <Icon size={18} />
            <span>{label.split(" ")[0]}</span>
          </a>
        ))}
        <button
          type="button"
          className="app-mobile-link"
          aria-label="Open more menu"
          aria-expanded={false}
          onClick={() => setOpenMobile(true)}
        >
          <MoreHorizontal size={18} />
          <span>More</span>
        </button>
      </nav>

      <LogoutConfirmDialog
        open={logoutDialogOpen}
        onOpenChange={setLogoutDialogOpen}
        onConfirm={confirmLogout}
      />
    </>
  );
}

export function Status({ message, tone = "error" }: { message: string; tone?: "error" | "warning" | "info" }) {
  return <Notice message={message} tone={tone} />;
}
