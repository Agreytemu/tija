import { useEffect, useState, type ReactNode } from "react";
import {
  ArrowRight,
  CalendarDays,
  CircleDollarSign,
  Package,
  ReceiptText,
  ShoppingCart,
  TrendingUp,
  TriangleAlert,
  WalletCards,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import Workspace, { Status } from "../components/Workspace";
import { EmptyState, LoadingRows } from "../components/Feedback";
import { api, money } from "../lib/api";
import { navigate } from "../routing";
import useDateFilter from "../hooks/use-date-filter";
import DateFilterCard from "../components/ui/date-filter-card";

type DashboardData = {
  today: { sales: number; saleCount: number; expenses: number; expenseCount: number; purchasesToday: number };
  allTime: { revenue: number; cogs: number; grossProfit: number; netProfit: number };
  debts: number;
  productCount: number;
  lowStockCount: number;
  lowStockProducts: { id: string; name: string; quantity: number }[];
  recentSales: { id: string; saleNumber: string; total: string; paymentStatus: string; createdAt: string; customer?: { name: string } | null }[];
};

type SaleWithPayments = { id: string; total: string; createdAt: string; payments: { amount: string; createdAt?: string }[] };
type Purchase = { id: string; reference?: string | null; total: string; createdAt: string; supplier?: { name: string } | null };
type SalesPoint = { label: string; date: string; total: number };

export default function Dashboard() {
  const { range } = useDateFilter();
  const [data, setData] = useState<DashboardData | null>(null);
  const [paymentsToday, setPaymentsToday] = useState<number | null>(null);
  const [weeklySales, setWeeklySales] = useState<SalesPoint[] | null>(null);
  const [recentPurchases, setRecentPurchases] = useState<Purchase[] | null>(null);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void (async () => {
      try {
        const current = await api<{ role: string }>("/api/v1/businesses/current");
        if (current.role === "SALES_STAFF") {
          navigate("/sales");
          return;
        }
      } catch (error) {
        setStatus(error instanceof Error ? error.message : "Could not verify dashboard access.");
        setLoading(false);
        return;
      }
      try {
        setData(await api<DashboardData>(`/api/v1/reports/dashboard?from=${encodeURIComponent(range.start)}&to=${encodeURIComponent(range.end)}&endExclusive=true`));
      } catch (error) {
        setStatus(error instanceof Error ? error.message : "Failed to load overview.");
      } finally {
        setLoading(false);
      }
      try {
        const sales = await api<SaleWithPayments[]>("/api/v1/sales");
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        const weekStart = new Date(today);
        weekStart.setDate(weekStart.getDate() - 6);
        const dailyTotals = new Map<string, number>();
        for (const sale of sales) {
          const createdAt = new Date(sale.createdAt);
          if (createdAt >= weekStart && createdAt < tomorrow) {
            const key = `${createdAt.getFullYear()}-${createdAt.getMonth()}-${createdAt.getDate()}`;
            dailyTotals.set(key, (dailyTotals.get(key) ?? 0) + Number(sale.total));
          }
        }
        const points: SalesPoint[] = Array.from({ length: 7 }, (_, index) => {
          const date = new Date(weekStart);
          date.setDate(weekStart.getDate() + index);
          const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
          return {
            label: new Intl.DateTimeFormat("en", { weekday: "short" }).format(date),
            date: new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(date),
            total: dailyTotals.get(key) ?? 0,
          };
        });
        const paymentsReceivedToday = sales.reduce((sum, sale) => sum + sale.payments.reduce((paid, payment) => {
          if (!payment.createdAt) return paid;
          const paidAt = new Date(payment.createdAt);
          return paidAt >= today && paidAt < tomorrow ? paid + Number(payment.amount) : paid;
        }, 0), 0);
        setPaymentsToday(paymentsReceivedToday);
        setWeeklySales(points);
      } catch (error) {
        setPaymentsToday(null);
        setWeeklySales(null);
        setStatus(error instanceof Error ? error.message : "Could not load sales activity.");
      }
      try {
        setRecentPurchases((await api<Purchase[]>("/api/v1/purchases")).slice(0, 4));
      } catch (error) {
        setRecentPurchases(null);
        setStatus(error instanceof Error ? error.message : "Could not load recent purchases.");
      }
    })();
  }, [range.start, range.end]);

  const dateLabel = new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric" }).format(new Date());
  const maxWeeklySales = weeklySales?.reduce((max, point) => Math.max(max, point.total), 0) ?? 0;

  return (
    <Workspace
      title="Dashboard"
      subtitle="Overview"
      current="/dashboard"
      hidePageHeader
    >
      <Status message={status} />
      {loading ? (
        <Card className="card-panel"><LoadingRows rows={3} columns={4} /></Card>
      ) : !data ? (
        <Card className="card-panel"><EmptyState icon={<TriangleAlert size={26} />} title="Overview unavailable" description="Make sure the API is available and your account can view reports." /></Card>
      ) : (
        <div className="dashboard">
          <div className="dashboard-overview-heading">
            <div>
              <p>Business overview</p>
              <span>{dateLabel}</span>
            </div>
            <details className="dashboard-date-filter">
              <summary><CalendarDays size={15} /> Date range</summary>
              <div className="dashboard-date-filter-panel"><DateFilterCard /></div>
            </details>
          </div>

          <section className="dashboard-quick-strip" aria-label="Quick actions">
            <QuickAction icon={<Package />} label="Products in catalogue" value={`${data.productCount}`} action="View products" onClick={() => navigate("/products")} />
            <QuickAction icon={<ShoppingCart />} label="New sale" value="Create a sale" action="Start sale" onClick={() => navigate("/sales")} />
            <QuickAction icon={<ReceiptText />} label="Purchase stock" value="Add incoming stock" action="Record purchase" onClick={() => navigate("/purchases")} />
          </section>

          <section className="dashboard-metrics">
            <DashboardMetric label="Today's sales" value={money(data.today.sales)} detail={`${data.today.saleCount} completed sales`} icon={<TrendingUp />} tone="lime" />
            <DashboardMetric label="Expenses today" value={money(data.today.expenses)} detail={`${data.today.expenseCount} recorded expenses`} icon={<CircleDollarSign />} />
            <DashboardMetric label="Purchases today" value={money(data.today.purchasesToday)} detail="Supplier purchases" icon={<ReceiptText />} />
            <DashboardMetric label="Outstanding debts" value={money(data.debts)} detail="Credit sales remain unpaid" icon={<WalletCards />} tone="warning" />
          </section>

          <Card className="dashboard-panel dashboard-live-card">
            <CardHeader className="dashboard-panel-header">
              <div><CardTitle>Live overview</CardTitle><p>Sales activity for the last seven days</p></div>
              <a href="/reports" onClick={(event) => { event.preventDefault(); navigate("/reports"); }}>View reports <ArrowRight size={14} /></a>
            </CardHeader>
            <CardContent className="dashboard-live-content">
              <div className="dashboard-live-highlight">
                <div><span>Sales today</span><strong>{money(data.today.sales)}</strong></div>
                <small>{data.today.saleCount} sales recorded today</small>
              </div>
              {weeklySales ? (
                <div className="dashboard-sales-chart" role="img" aria-label="Sales totals for the last seven days">
                  <div className="dashboard-sales-bars">
                    {weeklySales.map((point) => (
                      <div className="dashboard-sales-bar-column" key={point.date} title={`${point.date}: ${money(point.total)}`}>
                        <span style={{ height: maxWeeklySales ? `${Math.max(4, point.total / maxWeeklySales * 100)}%` : "0%" }} />
                      </div>
                    ))}
                  </div>
                  <div className="dashboard-sales-labels" aria-hidden="true">
                    {weeklySales.map((point) => <span key={point.date}>{point.label}</span>)}
                  </div>
                  {maxWeeklySales === 0 && <p className="dashboard-chart-empty">No sales recorded in this period.</p>}
                </div>
              ) : (
                <p className="dashboard-chart-empty">Sales activity is unavailable right now.</p>
              )}
            </CardContent>
            <div className="dashboard-summary-grid">
              <div><span>Payments received today</span><strong>{paymentsToday === null ? "—" : money(paymentsToday)}</strong></div>
              <div><span>Gross profit to date</span><strong>{money(data.allTime.grossProfit)}</strong></div>
              <div><span>Net profit to date</span><strong>{money(data.allTime.netProfit)}</strong></div>
              <div><span>Low-stock products</span><strong>{data.lowStockCount}</strong></div>
            </div>
          </Card>

          <section className="dashboard-bottom-grid">
            <Card className="dashboard-panel dashboard-purchases">
              <CardHeader className="dashboard-panel-header">
                <div><CardTitle>Recent sales</CardTitle><p>Latest customer transactions</p></div>
                <a href="/sales" onClick={(event) => { event.preventDefault(); navigate("/sales"); }}>View all <ArrowRight size={14} /></a>
              </CardHeader>
              <CardContent className="dashboard-panel-body">
                {data.recentSales.length ? data.recentSales.slice(0, 4).map((sale) => (
                  <div className="dashboard-activity" key={sale.id}>
                    <div className="dashboard-activity-icon"><ShoppingCart size={17} /></div>
                    <div className="dashboard-activity-main"><strong>{sale.saleNumber}</strong><span>{sale.customer?.name ?? "Walk-in customer"} · {new Date(sale.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span></div>
                    <div className="dashboard-activity-value"><strong>{money(sale.total)}</strong><small>{sale.paymentStatus}</small></div>
                  </div>
                )) : <EmptyState icon={<ShoppingCart size={24} />} title="No recent sales" description="Completed sales will appear here." />}
              </CardContent>
            </Card>

            <Card className="dashboard-panel dashboard-purchases">
              <CardHeader className="dashboard-panel-header">
                <div><CardTitle>Recent purchases</CardTitle><p>Latest supplier activity</p></div>
                <a href="/purchases" onClick={(event) => { event.preventDefault(); navigate("/purchases"); }}>View all <ArrowRight size={14} /></a>
              </CardHeader>
              <CardContent className="dashboard-panel-body">
                {recentPurchases?.length ? recentPurchases.map((purchase) => (
                  <div className="dashboard-activity" key={purchase.id}>
                    <div className="dashboard-activity-icon"><ReceiptText size={17} /></div>
                    <div className="dashboard-activity-main"><strong>{purchase.reference || `Purchase #${purchase.id.slice(0, 8)}`}</strong><span>{purchase.supplier?.name ?? "Unknown supplier"} · {new Date(purchase.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span></div>
                    <div className="dashboard-activity-value"><strong>{money(purchase.total)}</strong></div>
                  </div>
                )) : <EmptyState icon={<ReceiptText size={24} />} title="No recent purchases" description="Supplier purchases will appear here." />}
              </CardContent>
            </Card>
          </section>
        </div>
      )}
    </Workspace>
  );
}

function DashboardMetric({ label, value, detail, icon, tone }: { label: string; value: string; detail: string; icon: ReactNode; tone?: "lime" | "warning" }) {
  return (
    <Card className={`dashboard-metric ${tone ? `dashboard-metric-${tone}` : ""}`}>
      <div className="dashboard-metric-top"><span>{label}</span><div>{icon}</div></div>
      <strong>{value}</strong>
      <small>{detail}</small>
    </Card>
  );
}

function QuickAction({ icon, label, value, action, onClick }: { icon: ReactNode; label: string; value: string; action: string; onClick: () => void }) {
  return (
    <button type="button" className="dashboard-quick-card" onClick={onClick}>
      <span className="dashboard-quick-icon">{icon}</span>
      <span className="dashboard-quick-copy"><small>{label}</small><strong>{value}</strong></span>
      <span className="dashboard-quick-action">{action}<ArrowRight size={14} /></span>
    </button>
  );
}
