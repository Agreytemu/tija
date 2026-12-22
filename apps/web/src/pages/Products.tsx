import { useEffect, useState, type FormEvent } from "react";
import { Boxes, PackageCheck, Plus, Search, Tags, TriangleAlert } from "lucide-react";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { NativeSelect } from "../components/ui/native-select";
import Workspace, { Status } from "../components/Workspace";
import { EmptyState, LoadingRows } from "../components/Feedback";
import { api, money } from "../lib/api";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../components/ui/dialog";
import { FeatureMetrics } from "../components/ui/feature-metrics";

type Category = { id: string; name: string };
type Unit = { id: string; name: string; code: string };
type Product = {
  id: string;
  name: string;
  sku?: string | null;
  quantity: string | number;
  minimumStock: string | number;
  buyingPrice: string | number;
  sellingPrice: string | number;
  active: boolean;
  category?: Category | null;
  baseUnit?: Unit | null;
};

const emptyForm = {
  name: "", sku: "", categoryId: "", baseUnitId: "", buyingPrice: "", sellingPrice: "",
  retailPrice: "", wholesalePrice: "", quantity: "0", minimumStock: "0",
};

export default function Products() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(emptyForm);
  const [newCategory, setNewCategory] = useState("");
  const [newUnit, setNewUnit] = useState("");

  async function load() {
    try {
      const [productData, categoryData, unitData] = await Promise.all([
        api<Product[]>("/api/v1/products"),
        api<Category[]>("/api/v1/categories"),
        api<Unit[]>("/api/v1/units"),
      ]);
      setProducts(productData);
      setCategories(categoryData);
      setUnits(unitData);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Failed to load products.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  async function createProduct(event: FormEvent) {
    event.preventDefault();
    setStatus("");
    try {
      await api("/api/v1/products", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          categoryId: form.categoryId || undefined,
          baseUnitId: form.baseUnitId || undefined,
          sku: form.sku || undefined,
          retailPrice: form.retailPrice || undefined,
          wholesalePrice: form.wholesalePrice || undefined,
        }),
      });
      setShowForm(false);
      setForm(emptyForm);
      await load();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Failed to create product.");
    }
  }

  async function createCategory(event: FormEvent) {
    event.preventDefault();
    if (!newCategory.trim()) return;
    try {
      await api("/api/v1/categories", { method: "POST", body: JSON.stringify({ name: newCategory }) });
      setNewCategory("");
      await load();
    } catch (error) { setStatus(error instanceof Error ? error.message : "Failed to create category."); }
  }

  async function createUnit(event: FormEvent) {
    event.preventDefault();
    if (!newUnit.trim()) return;
    try {
      await api("/api/v1/units", { method: "POST", body: JSON.stringify({ name: newUnit, code: newUnit.slice(0, 6) }) });
      setNewUnit("");
      await load();
    } catch (error) { setStatus(error instanceof Error ? error.message : "Failed to create unit."); }
  }

  const filtered = products.filter((product) =>
    `${product.name} ${product.sku ?? ""}`.toLowerCase().includes(search.toLowerCase()),
  );
  const activeCount = products.filter((product) => product.active).length;
  const lowStockCount = products.filter((product) => product.active && Number(product.quantity) <= Number(product.minimumStock)).length;

  return (
    <Workspace
      title="Products"
      subtitle="Inventory"
      description="Manage your product catalog, prices, and low-stock levels."
      current="/products"
      action={<Button onClick={() => setShowForm((value) => !value)}><Plus size={16} /> Add products</Button>}
    >
      <Status message={status} />
      <FeatureMetrics items={[
        { label: "Products", value: String(products.length), detail: "In your catalogue", icon: <Boxes /> },
        { label: "Active products", value: String(activeCount), detail: "Available for operations", icon: <PackageCheck />, tone: "lime" },
        { label: "Low stock", value: String(lowStockCount), detail: "At or below minimum", icon: <TriangleAlert />, tone: lowStockCount ? "warning" : undefined },
        { label: "Categories & units", value: `${categories.length} / ${units.length}`, detail: "Configured for products", icon: <Tags /> },
      ]} />

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="product-dialog">
          <DialogHeader>
            <DialogTitle>New product</DialogTitle>
            <DialogDescription>Add product inventory and pricing details.</DialogDescription>
          </DialogHeader>
          <div className="product-dialog-body">
            <form className="form-grid" onSubmit={createProduct}>
              <div className="form-field"><Label htmlFor="product-name">Name</Label><Input id="product-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
              <div className="form-field"><Label htmlFor="product-sku">SKU</Label><Input id="product-sku" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} /></div>
              <div className="form-field"><Label htmlFor="product-category">Category</Label><NativeSelect id="product-category" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}><option value="">Select category</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</NativeSelect></div>
              <div className="form-field"><Label htmlFor="product-unit">Unit</Label><NativeSelect id="product-unit" value={form.baseUnitId} onChange={(e) => setForm({ ...form, baseUnitId: e.target.value })}><option value="">Select unit</option>{units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</NativeSelect></div>
              <div className="form-field"><Label htmlFor="product-buying">Buying price</Label><Input id="product-buying" type="number" step="0.01" value={form.buyingPrice} onChange={(e) => setForm({ ...form, buyingPrice: e.target.value })} required /></div>
              <div className="form-field"><Label htmlFor="product-selling">Selling price</Label><Input id="product-selling" type="number" step="0.01" value={form.sellingPrice} onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })} required /></div>
              <div className="form-field"><Label htmlFor="product-retail">Retail price</Label><Input id="product-retail" type="number" step="0.01" value={form.retailPrice} onChange={(e) => setForm({ ...form, retailPrice: e.target.value })} /></div>
              <div className="form-field"><Label htmlFor="product-wholesale">Wholesale price</Label><Input id="product-wholesale" type="number" step="0.01" value={form.wholesalePrice} onChange={(e) => setForm({ ...form, wholesalePrice: e.target.value })} /></div>
              <div className="form-field"><Label htmlFor="product-qty">Opening quantity</Label><Input id="product-qty" type="number" step="0.001" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} /></div>
              <div className="form-field"><Label htmlFor="product-min">Minimum stock</Label><Input id="product-min" type="number" step="0.001" value={form.minimumStock} onChange={(e) => setForm({ ...form, minimumStock: e.target.value })} /></div>
              <div className="form-actions" style={{ gridColumn: "1 / -1" }}><Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button><Button type="submit">Save product</Button></div>
            </form>
          </div>
        </DialogContent>
      </Dialog>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="card-form" style={{ marginBottom: 0 }}>
          <CardHeader className="card-form-header"><CardTitle className="card-title">New category</CardTitle></CardHeader>
          <CardContent className="card-form-body"><form className="inline-form" onSubmit={createCategory}><Input value={newCategory} onChange={(e) => setNewCategory(e.target.value)} placeholder="Category name" aria-label="Category name" required /><Button type="submit" size="sm" variant="outline">Add</Button></form></CardContent>
        </Card>
        <Card className="card-form" style={{ marginBottom: 0 }}>
          <CardHeader className="card-form-header"><CardTitle className="card-title">New unit</CardTitle></CardHeader>
          <CardContent className="card-form-body"><form className="inline-form" onSubmit={createUnit}><Input value={newUnit} onChange={(e) => setNewUnit(e.target.value)} placeholder="For example: kg" aria-label="Unit name" required /><Button type="submit" size="sm" variant="outline">Add</Button></form></CardContent>
        </Card>
      </div>

      <Card className="card-panel" style={{ marginTop: 16 }}>
        <CardHeader className="card-panel-header">
          <CardTitle className="card-title">Product list <span className="count-pill">{products.length}</span></CardTitle>
          <div className="table-search"><Search size={15} /><Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products or SKU..." aria-label="Search products" /></div>
        </CardHeader>
        <CardContent className="card-panel-body flush">
          {loading ? <LoadingRows rows={3} columns={3} /> : (
            <div className="data-table-wrap"><table className="data-table">
              <thead><tr><th>Products</th><th>Category</th><th>Unit</th><th className="num">Stock</th><th className="num">Selling price</th><th>Status</th></tr></thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p.id}>
                    <td><strong>{p.name}</strong><small>{p.sku || "No SKU"}</small></td>
                    <td>{p.category?.name || "—"}</td>
                    <td>{p.baseUnit?.name || "—"}</td>
                    <td className={`num${Number(p.quantity) <= Number(p.minimumStock) ? " text-danger" : ""}`}>{p.quantity}</td>
                    <td className="num">{money(p.sellingPrice)}</td>
                    <td><span className={`status-badge ${p.active ? "status-active" : "status-disabled"}`}>{p.active ? "Active" : "Disabled"}</span></td>
                  </tr>
                ))}
                {!filtered.length && <tr><td colSpan={6}><EmptyState icon={<Boxes size={24} />} title={search ? "No matching products" : "No products yet"} description={search ? "Try another name or SKU." : "Add your first product to start recording sales."} /></td></tr>}
              </tbody>
            </table></div>
          )}
        </CardContent>
      </Card>
    </Workspace>
  );
}
