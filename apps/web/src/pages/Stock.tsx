import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeftRight, Boxes, Package, TriangleAlert } from "lucide-react";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { NativeSelect } from "../components/ui/native-select";
import Workspace, { Status } from "../components/Workspace";
import { EmptyState, LoadingRows } from "../components/Feedback";
import { api } from "../lib/api";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../components/ui/dialog";
import { FeatureMetrics } from "../components/ui/feature-metrics";

type Product = { id: string; name: string; quantity: string; minimumStock: string };
type Movement = { id: string; type: string; quantity: string; balance: string; reference?: string | null; createdAt: string; product: { name: string } };

export default function Stock() {
  const [products, setProducts] = useState<Product[]>([]);
  const [movements, setMovements] = useState<Movement[]>([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ productId: "", quantity: "", reason: "" });
  const [adjustDialog, setAdjustDialog] = useState(false);

  async function load() {
    try {
      const [productData, movementData] = await Promise.all([
        api<Product[]>("/api/v1/products"),
        api<Movement[]>("/api/v1/inventory/movements"),
      ]);
      setProducts(productData); setMovements(movementData);
    } catch (error) { setStatus(error instanceof Error ? error.message : "Failed to load stock."); }
    finally { setLoading(false); }
  }

  useEffect(() => { void load(); }, []);

  const lowStockCount = products.filter((product) => Number(product.quantity) <= Number(product.minimumStock)).length;
  const adjustmentCount = movements.filter((movement) => movement.type === "ADJUSTMENT").length;

  async function adjust(event: FormEvent) {
    event.preventDefault();
    setStatus("");
    try {
      await api("/api/v1/inventory/adjustments", { method: "POST", body: JSON.stringify(form) });
      setForm({ productId: "", quantity: "", reason: "" });
      setAdjustDialog(false);
      await load();
    } catch (error) { setStatus(error instanceof Error ? error.message : "Failed to adjust stock."); }
  }

  return (
    <Workspace
      title="Stock"
      subtitle="Inventory movements"
      description="Adjust balances and review every inventory movement."
      current="/stock"
      action={<Button onClick={() => setAdjustDialog(true)}><ArrowLeftRight size={16} /> Adjust stock</Button>}
    >
      <Status message={status} />
      <FeatureMetrics items={[
        { label: "Products tracked", value: String(products.length), detail: "In this business", icon: <Package /> },
        { label: "Low stock", value: String(lowStockCount), detail: "At or below minimum", icon: <TriangleAlert />, tone: lowStockCount ? "warning" : undefined },
        { label: "Recent movements", value: String(movements.length), detail: "Loaded movement records", icon: <Boxes />, tone: "lime" },
        { label: "Adjustments", value: String(adjustmentCount), detail: "In the movement list", icon: <ArrowLeftRight /> },
      ]} />
      <Dialog open={adjustDialog} onOpenChange={setAdjustDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>Adjust stock</DialogTitle><DialogDescription>Record a positive or negative inventory adjustment.</DialogDescription></DialogHeader>
          <form className="inline-form" onSubmit={adjust}>
            <div className="form-field">
              <Label htmlFor="stock-product">Products</Label>
              <NativeSelect id="stock-product" value={form.productId} onChange={(e) => setForm({ ...form, productId: e.target.value })} required>
                <option value="">Select products</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name} (stock {p.quantity})</option>)}
              </NativeSelect>
            </div>
            <div className="form-field"><Label htmlFor="stock-qty">Quantity (+ or -)</Label><Input id="stock-qty" type="number" step="0.001" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} placeholder="Quantity" required /></div>
            <div className="form-field"><Label htmlFor="stock-reason">Reason</Label><Input id="stock-reason" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="Adjustment reason" required /></div>
            <DialogFooter style={{ gridColumn: "1 / -1" }}><Button type="button" variant="outline" onClick={() => setAdjustDialog(false)}>Cancel</Button><Button type="submit">Save adjustment</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Card className="card-panel">
        <CardHeader className="card-panel-header"><CardTitle className="card-title">Stock movements <span className="count-pill">{movements.length}</span></CardTitle></CardHeader>
        <CardContent className="card-panel-body flush">
          {loading ? <LoadingRows rows={3} columns={4} /> : (
            <div className="data-table-wrap"><table className="data-table">
              <thead><tr><th>Products</th><th>Category</th><th className="num">Quantity</th><th className="num">Balance</th><th>Reference</th><th>Date</th></tr></thead>
              <tbody>
                {movements.map((m) => <tr key={m.id}><td><strong>{m.product.name}</strong></td><td><span className={`status-badge ${m.type === "ADJUSTMENT" ? "status-partial" : "status-active"}`}>{m.type}</span></td><td className="num">{m.quantity}</td><td className="num">{m.balance}</td><td>{m.reference || "—"}</td><td>{new Date(m.createdAt).toLocaleString("sw-TZ")}</td></tr>)}
                {!movements.length && <tr><td colSpan={6}><EmptyState icon={<Boxes size={24} />} title="No stock movements" description="Stock changes will be recorded here." /></td></tr>}
              </tbody>
            </table></div>
          )}
        </CardContent>
      </Card>
    </Workspace>
  );
}
