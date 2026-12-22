import { useEffect, useState } from "react";
import { CircleDollarSign, TrendingUp, WalletCards } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import Workspace, { Status } from "../components/Workspace";
import { EmptyState, LoadingRows } from "../components/Feedback";
import { api, money } from "../lib/api";
import useDateFilter from "../hooks/use-date-filter";
import { FeatureMetrics } from "../components/ui/feature-metrics";

type DashboardData = {
  today: { sales: number; saleCount: number; expenses: number; expenseCount: number; purchasesToday: number };
  allTime: { revenue: number; cogs: number; grossProfit: number; netProfit: number };
  debts: number;
  lowStockCount: number;
};

export default function Reports() {
  const { range } = useDateFilter();
  const [data, setData] = useState<DashboardData | null>(null);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void api<DashboardData>(`/api/v1/reports/dashboard?from=${encodeURIComponent(range.start)}&to=${encodeURIComponent(range.end)}`)
      .then(setData)
      .catch((error: Error) => setStatus(error.message))
      .finally(() => setLoading(false));
  }, [range.start, range.end]);

  return (
    <Workspace
      title="Reports"
      subtitle="Reports"
      description="Overview of sales, expenses, and profit from real business data."
      current="/reports"
    >
      <Status message={status} />
      {loading ? <Card className="card-panel"><LoadingRows rows={2} columns={4} /></Card> : !data ? (
        <Card className="card-panel"><EmptyState title="Reports unavailable" description="Make sure the API is available and your account can view reports." /></Card>
      ) : (
        <>
          <FeatureMetrics items={[
            { label: "Sales in range", value: money(data.today.sales), detail: `${data.today.saleCount} sales`, icon: <TrendingUp />, tone: "lime" },
            { label: "Expenses in range", value: money(data.today.expenses), detail: `${data.today.expenseCount} records`, icon: <CircleDollarSign /> },
            { label: "Gross profit", value: money(data.allTime.grossProfit), detail: "Revenue less product costs", icon: <TrendingUp /> },
            { label: "Net profit", value: money(data.allTime.netProfit), detail: "After operating expenses", icon: <WalletCards /> },
          ]} />
          <Card className="card-panel">
            <CardHeader className="card-panel-header"><CardTitle className="card-title">Business overview</CardTitle></CardHeader>
            <CardContent className="card-panel-body">
              <div className="report-list">
                <div className="report-row"><span>Total revenue</span><strong>{money(data.allTime.revenue)}</strong></div>
                <div className="report-row"><span>Cost of goods sold (COGS)</span><strong>{money(data.allTime.cogs)}</strong></div>
                <div className="report-row"><span>Today's purchases</span><strong>{money(data.today.purchasesToday)}</strong></div>
                <div className="report-row"><span>Outstanding debts</span><strong>{money(data.debts)}</strong></div>
                <div className="report-row"><span>Low-stock products</span><strong>{data.lowStockCount}</strong></div>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </Workspace>
  );
}

