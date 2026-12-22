import { useEffect, useMemo, useState, type FormEvent } from "react";
import { CircleDollarSign, Plus, Search, Users, X } from "lucide-react";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import Workspace, { Status } from "../components/Workspace";
import { EmptyState, LoadingRows } from "../components/Feedback";
import { api, money } from "../lib/api";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../components/ui/dialog";
import { Label } from "../components/ui/label";
import { FeatureMetrics } from "../components/ui/feature-metrics";

type Customer = { id: string; name: string; phone?: string | null; outstandingDebt: number };
type CustomerDetail = Customer & { sales: { id: string; saleNumber: string; total: string; amountPaid: number; balance: number; createdAt: string }[] };

export default function Customers() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selected, setSelected] = useState<CustomerDetail | null>(null);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ name: "", phone: "" });

  async function load() {
    try { setCustomers(await api<Customer[]>("/api/v1/customers")); }
    catch (error) { setStatus(error instanceof Error ? error.message : "Failed to load customers."); }
    finally { setLoading(false); }
  }

  useEffect(() => { void load(); }, []);

  async function create(event: FormEvent) {
    event.preventDefault();
    setStatus("");
    try {
      await api("/api/v1/customers", { method: "POST", body: JSON.stringify({ name: form.name, phone: form.phone || undefined }) });
      setForm({ name: "", phone: "" });
      setShowForm(false);
      await load();
    } catch (error) { setStatus(error instanceof Error ? error.message : "Failed to create customer."); }
  }

  async function open(customer: Customer) {
    try { setSelected(await api<CustomerDetail>(`/api/v1/customers/${customer.id}`)); }
    catch (error) { setStatus(error instanceof Error ? error.message : "Failed to load customer details."); }
  }

  const filtered = useMemo(() => customers.filter((c) => `${c.name} ${c.phone ?? ""}`.toLowerCase().includes(search.toLowerCase())), [customers, search]);
  const totalDebt = customers.reduce((sum, customer) => sum + Number(customer.outstandingDebt || 0), 0);
  const customersWithDebt = customers.filter((customer) => Number(customer.outstandingDebt) > 0).length;

  return (
    <Workspace
      title="Customers"
      subtitle="Customers"
      description="Customer directory and outstanding balances."
      current="/customers"
      action={<Button onClick={() => setShowForm(true)}><Plus size={16} /> New customer</Button>}
    >
      <Status message={status} />
      <FeatureMetrics items={[
        { label: "Customers", value: String(customers.length), detail: "In your directory", icon: <Users />, tone: "lime" },
        { label: "With outstanding debt", value: String(customersWithDebt), detail: "Customer accounts", icon: <CircleDollarSign />, tone: customersWithDebt ? "warning" : undefined },
        { label: "Outstanding balance", value: money(totalDebt), detail: "Across customer accounts", icon: <CircleDollarSign /> },
        { label: "Search results", value: String(filtered.length), detail: search ? "Matching this search" : "Showing all customers", icon: <Search /> },
      ]} />
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New customer</DialogTitle>
            <DialogDescription>Add customer contact and account information.</DialogDescription>
          </DialogHeader>
          <form className="form-grid" onSubmit={create}>
            <div className="form-field"><Label htmlFor="customer-name">Name</Label><Input id="customer-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
            <div className="form-field"><Label htmlFor="customer-phone">Phone</Label><Input id="customer-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            <DialogFooter style={{ gridColumn: "1 / -1" }}>
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button type="submit">Save customer</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Card className="card-panel">
        <CardHeader className="card-panel-header">
          <CardTitle className="card-title">Customers <span className="count-pill">{customers.length}</span></CardTitle>
          <div className="table-search"><Search size={15} /><Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name au phone..." aria-label="Search customer" /></div>
        </CardHeader>
        <CardContent className="card-panel-body flush">
          {loading ? <LoadingRows rows={3} columns={3} /> : (
            <div className="data-table-wrap"><table className="data-table">
              <thead><tr><th>Name</th><th>Simu</th><th className="num">Deni lililobaki</th><th></th></tr></thead>
              <tbody>
                {filtered.map((c) => (
                  <tr key={c.id}>
                    <td><strong>{c.name}</strong></td>
                    <td>{c.phone || "—"}</td>
                    <td className={`num${Number(c.outstandingDebt) > 0 ? " text-danger" : ""}`}>{money(c.outstandingDebt)}</td>
                    <td><Button size="sm" variant="outline" onClick={() => void open(c)}>Angalia</Button></td>
                  </tr>
                ))}
                {!filtered.length && <tr><td colSpan={4}><EmptyState icon={<Users size={24} />} title={search ? "No matching customer" : "No customers yet"} description={search ? "Try another name." : "New customers will appear here."} /></td></tr>}
              </tbody>
            </table></div>
          )}
        </CardContent>
      </Card>

      {selected && (
        <Card className="card-panel" style={{ marginTop: 16 }}>
          <CardHeader className="card-panel-header">
            <CardTitle className="card-title">{selected.name} · Deni {money(selected.outstandingDebt)}</CardTitle>
            <Button size="sm" variant="ghost" onClick={() => setSelected(null)}><X size={15} /> Funga</Button>
          </CardHeader>
          <CardContent className="card-panel-body flush">
            <div className="data-table-wrap"><table className="data-table">
              <thead><tr><th>Sales</th><th className="num">Total</th><th className="num">Lililolipwa</th><th className="num">Baki</th><th>Date</th></tr></thead>
              <tbody>
                {selected.sales.map((s) => <tr key={s.id}><td>{s.saleNumber}</td><td className="num">{money(s.total)}</td><td className="num">{money(s.amountPaid)}</td><td className="num">{money(s.balance)}</td><td>{new Date(s.createdAt).toLocaleDateString("sw-TZ")}</td></tr>)}
                {!selected.sales.length && <tr><td colSpan={5}><EmptyState title="No sales for this customer" /></td></tr>}
              </tbody>
            </table></div>
          </CardContent>
        </Card>
      )}
    </Workspace>
  );
}
