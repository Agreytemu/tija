import { useEffect, useMemo, useState } from "react";
import { Minus, PackageSearch, Plus, ReceiptText, Trash2, Truck } from "lucide-react";
import Workspace, { Status } from "../components/Workspace";
import { SearchInput } from "../components/ui/search-input";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../components/ui/dialog";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { NativeSelect } from "../components/ui/native-select";
import { api, money } from "../lib/api";
import { FeatureMetrics } from "../components/ui/feature-metrics";

type Product = { id: string; name: string; sku?: string; quantity: string; buyingPrice: string; categoryId?: string };
type Category = { id: string; name: string };
type Supplier = { id: string; name: string; phone?: string };
type Purchase = { id: string; reference?: string; total: string; paidAmount: string; createdAt: string; supplier?: Supplier; items: { quantity: string; unitCost: string; product: { name: string } }[] };
type Line = { productId: string; quantity: number; unitCost: number; discount: number };

export default function Purchases() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [supplierId, setSupplierId] = useState("");
  const [reference, setReference] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const [paidAmount, setPaidAmount] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [supplierDialog, setSupplierDialog] = useState(false);
  const [supplierName, setSupplierName] = useState("");
  const [supplierPhone, setSupplierPhone] = useState("");
  const [editPurchaseId, setEditPurchaseId] = useState("");
  const [editReason, setEditReason] = useState("");
  const [editItems, setEditItems] = useState<{ productId: string; quantity: number; unitCost: number }[]>([]);

  async function load() {
    setLoading(true);
    try {
      const [productData, categoryData, supplierData, purchaseData] = await Promise.all([
        api<Product[]>("/api/v1/products"),
        api<Category[]>("/api/v1/categories"),
        api<Supplier[]>("/api/v1/suppliers"),
        api<Purchase[]>("/api/v1/purchases"),
      ]);
      setProducts(productData); setCategories(categoryData); setSuppliers(supplierData); setPurchases(purchaseData);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Failed to load purchase workspace.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  const available = useMemo(() => products.filter((product) =>
    (!category || product.categoryId === category) &&
    `${product.name} ${product.sku ?? ""}`.toLowerCase().includes(search.toLowerCase()),
  ), [products, category, search]);

  function addProduct(product: Product) {
    setLines((current) => {
      const existing = current.find((line) => line.productId === product.id);
      if (existing) return current.map((line) => line.productId === product.id ? { ...line, quantity: line.quantity + 1 } : line);
      return [...current, { productId: product.id, quantity: 1, unitCost: Number(product.buyingPrice), discount: 0 }];
    });
  }

  const subtotal = lines.reduce((sum, line) => sum + line.quantity * line.unitCost, 0);
  const discount = lines.reduce((sum, line) => sum + (line.discount || 0), 0);
  const total = Math.max(subtotal - discount, 0);
  const paid = Number(paidAmount) || 0;
  const balance = Math.max(total - paid, 0);
  const selectedSupplier = suppliers.find((supplier) => supplier.id === supplierId);

  async function createSupplier() {
    if (!supplierName.trim()) return;
    try {
      const supplier = await api<Supplier>("/api/v1/suppliers", { method: "POST", body: JSON.stringify({ name: supplierName, phone: supplierPhone || undefined }) });
      setSuppliers((current) => [...current, supplier]);
      setSupplierId(supplier.id);
      setSupplierDialog(false);
      setSupplierName("");
      setSupplierPhone("");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Failed to create supplier.");
    }
  }

  async function completePurchase() {
    if (!lines.length) return;
    if (paid < 0 || paid > total) {
      setStatus("Amount paid must be between zero and the purchase total.");
      setConfirmOpen(false);
      return;
    }
    try {
      await api("/api/v1/purchases", {
        method: "POST",
        body: JSON.stringify({
          supplierId: supplierId || undefined,
          reference: reference || undefined,
          paidAmount: paid,
          items: lines.map((line) => ({ productId: line.productId, quantity: line.quantity, unitCost: line.unitCost })),
        }),
      });
      setLines([]); setSupplierId(""); setReference(""); setPaidAmount(""); setPaymentMethod("CASH"); setConfirmOpen(false);
      setStatus("Purchase completed successfully.");
      await load();
    } catch (error) {
      setConfirmOpen(false);
      setStatus(error instanceof Error ? error.message : "Failed to complete purchase.");
    }
  }

  function openEdit(purchase: Purchase) {
    const within24Hours = Date.now() - new Date(purchase.createdAt).getTime() <= 24 * 60 * 60 * 1000;
    if (!within24Hours) return;
    setEditPurchaseId(purchase.id);
    setEditReason("");
    setEditItems(purchase.items.map((item) => ({
      productId: products.find((product) => product.name === item.product.name)?.id ?? "",
      quantity: Number(item.quantity),
      unitCost: Number(item.unitCost),
    })).filter((item) => item.productId));
  }

  async function savePurchaseEdit() {
    if (!editPurchaseId || editReason.trim().length < 5 || !editItems.length) {
      setStatus("Provide an edit reason and at least one item.");
      return;
    }
    try {
      await api(`/api/v1/purchases/${editPurchaseId}`, {
        method: "PATCH",
        body: JSON.stringify({ reason: editReason, items: editItems }),
      });
      setEditPurchaseId("");
      setStatus("Purchase edit completed.");
      await load();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Failed to edit purchase.");
    }
  }

  return (
    <Workspace title="Purchases" subtitle="Procurement" description="Build and complete a purchase transaction." current="/purchases">
      <Status message={status} />
      <FeatureMetrics items={[
        { label: "Products available", value: String(available.length), detail: "Matching current filters", icon: <PackageSearch /> },
        { label: "Suppliers", value: String(suppliers.length), detail: "Available for procurement", icon: <Truck />, tone: "lime" },
        { label: "Items in draft", value: String(lines.reduce((sum, line) => sum + line.quantity, 0)), detail: "Current purchase quantities", icon: <Plus /> },
        { label: "Purchase total", value: money(total), detail: "Current draft amount", icon: <ReceiptText /> },
      ]} />
      <div className="pos-workspace purchase-workspace">
        <section className="pos-discovery">
          <div className="pos-toolbar">
            <SearchInput value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search product or SKU" buttonLabel="Search products" />
          </div>
          <div className="pos-category-row">
            <button type="button" className={!category ? "active" : ""} onClick={() => setCategory("")}>All</button>
            {categories.map((item) => <button type="button" key={item.id} className={category === item.id ? "active" : ""} onClick={() => setCategory(item.id)}>{item.name}</button>)}
          </div>
          {loading ? <div className="pos-empty">Loading products...</div> : (
            <div className="pos-product-grid">
              {available.map((product) => (
                <button type="button" className="pos-product" key={product.id} onClick={() => addProduct(product)}>
                  <div className="pos-product-icon"><PackageSearch size={22} /></div>
                  <strong>{product.name}</strong>
                  <span>{product.sku || "No SKU"} · stock {product.quantity}</span>
                  <b>{money(product.buyingPrice)} cost</b>
                  <Plus size={16} className="pos-product-add" />
                </button>
              ))}
              {!available.length && <div className="pos-empty">No products match this view.</div>}
            </div>
          )}
        </section>

        <aside className="pos-sale purchase-sale">
          <CardHeader className="pos-sale-header">
            <div><CardTitle>Purchase details</CardTitle><p>{lines.length} item{lines.length === 1 ? "" : "s"} in purchase</p></div>
            <Button variant="ghost" size="sm" onClick={() => setLines([])} disabled={!lines.length}>Clear</Button>
          </CardHeader>
          <div className="pos-customer">
            <div className="pos-customer-label"><Truck size={16} /><span>Supplier</span></div>
            <NativeSelect value={supplierId} onChange={(event) => setSupplierId(event.target.value)}><option value="">No supplier</option>{suppliers.map((supplier) => <option value={supplier.id} key={supplier.id}>{supplier.name}</option>)}</NativeSelect>
            <Button variant="outline" size="sm" onClick={() => setSupplierDialog(true)}><Plus size={15} /> New</Button>
          </div>
          {selectedSupplier && <div className="pos-customer-meta">{selectedSupplier.phone || "No phone"}</div>}
          <div className="form-field purchase-reference"><Label htmlFor="purchase-reference">Purchase reference</Label><Input id="purchase-reference" value={reference} onChange={(event) => setReference(event.target.value)} placeholder="Optional" /></div>

          <div className="pos-cart">
            {lines.map((line) => {
              const product = products.find((item) => item.id === line.productId)!;
              return (
                <div className="pos-cart-line purchase-line" key={line.productId}>
                  <div className="pos-cart-info"><strong>{product.name}</strong><span>Stock {product.quantity}</span></div>
                  <div className="purchase-line-fields">
                    <div className="pos-qty">
                      <button type="button" aria-label={`Decrease ${product.name}`} onClick={() => setLines((current) => current.map((item) => item.productId === line.productId ? { ...item, quantity: Math.max(1, item.quantity - 1) } : item))}><Minus size={13} /></button>
                      <Input aria-label={`${product.name} quantity`} type="number" min="1" step="1" value={line.quantity} onChange={(event) => setLines((current) => current.map((item) => item.productId === line.productId ? { ...item, quantity: Math.max(1, Number(event.target.value) || 1) } : item))} />
                      <button type="button" aria-label={`Increase ${product.name}`} onClick={() => setLines((current) => current.map((item) => item.productId === line.productId ? { ...item, quantity: item.quantity + 1 } : item))}><Plus size={13} /></button>
                    </div>
                    <Input aria-label={`${product.name} unit cost`} type="number" min="0" step="0.01" value={line.unitCost} onChange={(event) => setLines((current) => current.map((item) => item.productId === line.productId ? { ...item, unitCost: Math.max(0, Number(event.target.value) || 0) } : item))} />
                  </div>
                  <strong className="pos-line-total">{money(line.quantity * line.unitCost - line.discount)}</strong>
                  <button type="button" className="pos-remove" aria-label={`Remove ${product.name}`} onClick={() => setLines((current) => current.filter((item) => item.productId !== line.productId))}><Trash2 size={15} /></button>
                </div>
              );
            })}
            {!lines.length && <div className="pos-cart-empty"><ReceiptText size={26} /><strong>No items yet</strong><span>Select products to build this purchase.</span></div>}
          </div>

          <div className="pos-payment">
            <Label htmlFor="purchase-payment-method">Payment method</Label>
            <NativeSelect id="purchase-payment-method" value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}>
              <option value="CASH">Cash</option>
              <option value="MOBILE_MONEY">Mobile money</option>
              <option value="CREDIT">Supplier credit / unpaid</option>
            </NativeSelect>
            <div className="form-field"><Label htmlFor="purchase-paid">Amount paid</Label><Input id="purchase-paid" type="number" min="0" max={total} step="0.01" value={paidAmount} onChange={(event) => setPaidAmount(event.target.value)} /></div>
          </div>

          <div className="pos-summary">
            <div><span>Subtotal</span><strong>{money(subtotal)}</strong></div>
            <div><span>Discount</span><strong>-{money(discount)}</strong></div>
            <div className="pos-total"><span>Total</span><strong>{money(total)}</strong></div>
            <div><span>Outstanding supplier balance</span><strong>{money(balance)}</strong></div>
          </div>
          <Button className="pos-complete" disabled={!lines.length} onClick={() => setConfirmOpen(true)}>Complete purchase</Button>
        </aside>
      </div>

      <Dialog open={supplierDialog} onOpenChange={setSupplierDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>New supplier</DialogTitle><DialogDescription>Add a supplier without losing this purchase.</DialogDescription></DialogHeader>
          <div className="form-grid"><div className="form-field"><Label htmlFor="quick-supplier-name">Name</Label><Input id="quick-supplier-name" value={supplierName} onChange={(event) => setSupplierName(event.target.value)} /></div><div className="form-field"><Label htmlFor="quick-supplier-phone">Phone</Label><Input id="quick-supplier-phone" value={supplierPhone} onChange={(event) => setSupplierPhone(event.target.value)} /></div></div>
          <DialogFooter><Button variant="outline" onClick={() => setSupplierDialog(false)}>Cancel</Button><Button onClick={createSupplier}>Add supplier</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Confirm purchase</DialogTitle><DialogDescription>Stock and supplier balances will update after successful save.</DialogDescription></DialogHeader>
          <div className="report-list"><div className="report-row"><span>Items</span><strong>{lines.reduce((sum, line) => sum + line.quantity, 0)}</strong></div><div className="report-row"><span>Total</span><strong>{money(total)}</strong></div><div className="report-row"><span>Payment</span><strong>{paymentMethod}</strong></div></div>
          <DialogFooter><Button variant="outline" onClick={() => setConfirmOpen(false)}>Back</Button><Button onClick={completePurchase}>Confirm & complete</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Card className="pos-history">
        <CardHeader className="card-panel-header"><CardTitle>Recent purchases</CardTitle></CardHeader>
        <CardContent className="card-panel-body">
          {purchases.slice(0, 8).map((purchase) => {
            const editable = Date.now() - new Date(purchase.createdAt).getTime() <= 24 * 60 * 60 * 1000;
            return (
              <div className="pos-history-row" key={purchase.id}>
                <strong>{purchase.reference || purchase.id.slice(0,8)}</strong>
                <span>{purchase.supplier?.name || "No supplier"} · {purchase.items.length} items · {editable ? "Editable for 24h" : "Edit window expired"}</span>
                <b>{money(purchase.total)}</b>
                <Button variant="outline" size="sm" disabled={!editable} onClick={() => openEdit(purchase)}>Edit</Button>
              </div>
            );
          })}
          {!purchases.length && <div className="pos-empty">No purchases yet.</div>}
        </CardContent>
      </Card>

      <Dialog open={Boolean(editPurchaseId)} onOpenChange={(open) => { if (!open) setEditPurchaseId(""); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit purchase</DialogTitle><DialogDescription>Changes reconcile stock and are audit logged.</DialogDescription></DialogHeader>
          <div className="form-grid">
            <div className="form-field" style={{ gridColumn: "1 / -1" }}><Label htmlFor="edit-purchase-reason">Reason for edit</Label><Input id="edit-purchase-reason" value={editReason} onChange={(event) => setEditReason(event.target.value)} /></div>
            {editItems.map((item, index) => (
              <div className="purchase-edit-row" key={`${item.productId}-${index}`}>
                <strong>{products.find((product) => product.id === item.productId)?.name}</strong>
                <Input type="number" min="0.001" step="0.001" value={item.quantity} onChange={(event) => setEditItems((current) => current.map((row, i) => i === index ? { ...row, quantity: Number(event.target.value) || 0 } : row))} />
                <Input type="number" min="0" step="0.01" value={item.unitCost} onChange={(event) => setEditItems((current) => current.map((row, i) => i === index ? { ...row, unitCost: Number(event.target.value) || 0 } : row))} />
              </div>
            ))}
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setEditPurchaseId("")}>Cancel</Button><Button onClick={savePurchaseEdit}>Save edit</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </Workspace>
  );
}
