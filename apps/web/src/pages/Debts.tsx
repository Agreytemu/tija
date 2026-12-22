import { useEffect, useState, type FormEvent } from "react";
import { CircleDollarSign, WalletCards, X } from "lucide-react";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { NativeSelect } from "../components/ui/native-select";
import Workspace, { Status } from "../components/Workspace";
import { EmptyState, LoadingRows } from "../components/Feedback";
import { api, money } from "../lib/api";
import { FeatureMetrics } from "../components/ui/feature-metrics";

type Debt = {
  saleId: string;
  saleNumber: string;
  customer?: { id: string; name: string; phone?: string } | null;
  total: number;
  amountPaid: number;
  balance: number;
  paymentStatus: string;
  createdAt: string;
};
type DebtResponse = { totalOutstanding: number; debts: Debt[] };

export default function Debts() {
  const [data, setData] = useState<DebtResponse | null>(null);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState<string | null>(null);
  const [form, setForm] = useState({ amount: "", method: "CASH", reference: "" });

  async function load() {
    try { setData(await api<DebtResponse>("/api/v1/debts")); }
    catch (error) { setStatus(error instanceof Error ? error.message : "Failed to load debts."); }
    finally { setLoading(false); }
  }

  useEffect(() => { void load(); }, []);

  const amountsAlreadyPaid = data?.debts.reduce((sum, debt) => sum + debt.amountPaid, 0) ?? 0;
  const partialCount = data?.debts.filter((debt) => debt.paymentStatus === "PARTIAL").length ?? 0;

  async function recordPayment(event: FormEvent) {
    event.preventDefault();
    if (!paying) return;
    setStatus("");
    try {
      await api(`/api/v1/sales/${paying}/payments`, {
        method: "POST",
        body: JSON.stringify({ amount: form.amount, method: form.method, reference: form.reference || undefined }),
      });
      setPaying(null);
      setForm({ amount: "", method: "CASH", reference: "" });
      await load();
    } catch (error) { setStatus(error instanceof Error ? error.message : "Failed to record payment."); }
  }

  return (
    <Workspace
      title="Debts"
      subtitle="Debts & payments"
      description="Track credit Sales and record received payments."
      current="/debts"
    >
      <Status message={status} />
      {loading ? <Card className="card-panel"><LoadingRows rows={2} columns={2} /></Card> : (
        <FeatureMetrics items={[
          { label: "Outstanding debt", value: money(data?.totalOutstanding ?? 0), detail: "Remaining balance on credit sales", icon: <WalletCards />, tone: "warning" },
          { label: "Open accounts", value: String(data?.debts.length ?? 0), detail: "Sales awaiting full payment", icon: <CircleDollarSign />, tone: "lime" },
          { label: "Partially paid", value: String(partialCount), detail: "Accounts with a payment recorded", icon: <CircleDollarSign /> },
          { label: "Already paid", value: money(amountsAlreadyPaid), detail: "Payments on open credit sales", icon: <CircleDollarSign /> },
        ]} />
      )}

      <Card className="card-panel">
        <CardHeader className="card-panel-header"><CardTitle className="card-title">Debt list <span className="count-pill">{data?.debts.length ?? 0}</span></CardTitle></CardHeader>
        <CardContent className="card-panel-body flush">
          {loading ? <LoadingRows rows={3} columns={4} /> : (
            <div className="data-table-wrap"><table className="data-table">
              <thead><tr><th>Sales</th><th>Mteja</th><th className="num">Total</th><th className="num">Lililolipwa</th><th className="num">Baki</th><th></th></tr></thead>
              <tbody>
                {data?.debts.map((debt) => (
                  <tr key={debt.saleId}>
                    <td><strong>{debt.saleNumber}</strong></td>
                    <td>{debt.customer?.name || "Mteja wa kawaida"}</td>
                    <td className="num">{money(debt.total)}</td>
                    <td className="num">{money(debt.amountPaid)}</td>
                    <td className="num text-danger">{money(debt.balance)}</td>
                    <td><Button size="sm" variant="outline" onClick={() => { setPaying(debt.saleId); setForm({ ...form, amount: String(debt.balance) }); }}>Lipia</Button></td>
                  </tr>
                ))}
                {!data?.debts.length && <tr><td colSpan={6}><EmptyState icon={<WalletCards size={24} />} title="No debts" description="All sales are fully paid or no credit sales have been recorded." /></td></tr>}
              </tbody>
            </table></div>
          )}
        </CardContent>
      </Card>

      {paying && (
        <Card className="card-form" style={{ marginTop: 16 }}>
          <CardHeader className="card-form-header">
            <CardTitle className="card-title">Record payment</CardTitle>
            <Button size="sm" variant="ghost" onClick={() => setPaying(null)}><X size={15} /> Funga</Button>
          </CardHeader>
          <CardContent className="card-form-body">
            <form className="inline-form" onSubmit={recordPayment}>
              <div className="form-field"><Label htmlFor="debt-amount">Amount</Label><Input id="debt-amount" type="number" step="0.01" min="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required /></div>
              <div className="form-field"><Label htmlFor="debt-method">Payment method</Label><NativeSelect id="debt-method" value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}><option value="CASH">Cash</option><option value="MOBILE_MONEY">M-Pesa</option><option value="BANK_TRANSFER">Bank</option></NativeSelect></div>
              <div className="form-field"><Label htmlFor="debt-reference">Reference (si lazima)</Label><Input id="debt-reference" value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} /></div>
              <Button type="submit">Save payment</Button>
            </form>
          </CardContent>
        </Card>
      )}
    </Workspace>
  );
}
