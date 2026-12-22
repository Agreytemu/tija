import { useEffect, useMemo, useState } from "react";
import { Minus, PackageSearch, Plus, ReceiptText, Trash2, UserRound, Users } from "lucide-react";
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

type Product = { id: string; name: string; sku?: string; quantity: string; sellingPrice: string; categoryId?: string; prices?: { type: string; price: string }[] };
type Category = { id: string; name: string };
type Customer = { id: string; name: string; phone?: string; outstandingDebt?: number };
type Sale = { id: string; saleNumber: string; total: string; paymentStatus: string; createdAt: string; customer?: Customer; items: { quantity: string; product: { name: string } }[] };
type CartLine = { productId: string; quantity: number; unitPrice: number };

export default function Sales() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [priceType, setPriceType] = useState<"RETAIL" | "WHOLESALE">("RETAIL");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const [amountPaid, setAmountPaid] = useState("");
  const [reference, setReference] = useState("");
  const [discount, setDiscount] = useState("0");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [customerDialog, setCustomerDialog] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");

  async function load() {
    setLoading(true);
    try {
      const [productData, categoryData, customerData, saleData] = await Promise.all([
        api<Product[]>("/api/v1/products?active=true"),
        api<Category[]>("/api/v1/categories"),
        api<Customer[]>("/api/v1/customers"),
        api<Sale[]>("/api/v1/sales"),
      ]);
      setProducts(productData);
      setCategories(categoryData);
      setCustomers(customerData);
      setSales(saleData);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Failed to load POS workspace.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  function priceFor(product: Product) {
    return Number(product.prices?.find((p) => p.type === priceType)?.price ?? product.sellingPrice);
  }

  const availableProducts = useMemo(() => products.filter((product) =>
    Number(product.quantity) > 0 &&
    (!category || product.categoryId === category) &&
    `${product.name} ${product.sku ?? ""}`.toLowerCase().includes(search.toLowerCase()),
  ), [products, category, search]);

  function addProduct(product: Product) {
    setCart((current) => {
      const existing = current.find((line) => line.productId === product.id);
      if (existing) {
        if (existing.quantity >= Number(product.quantity)) return current;
        return current.map((line) => line.productId === product.id ? { ...line, quantity: line.quantity + 1 } : line);
      }
      return [...current, { productId: product.id, quantity: 1, unitPrice: priceFor(product) }];
    });
  }

  function updateLine(productId: string, patch: Partial<CartLine>) {
    setCart((current) => current.map((line) => line.productId === productId ? { ...line, ...patch } : line));
  }

  const subtotal = cart.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0);
  const discountAmount = Math.min(Math.max(Number(discount) || 0, 0), subtotal);
  const total = subtotal - discountAmount;
  const paid = paymentMethod === "CREDIT" ? (Number(amountPaid) || 0) : total;
  const balance = Math.max(total - paid, 0);
  const change = paymentMethod === "CASH" ? Math.max(paid - total, 0) : 0;
  const cartItemCount = cart.reduce((sum, line) => sum + line.quantity, 0);
  const selectedCustomer = customers.find((customer) => customer.id === customerId);

  async function createCustomer() {
    if (!customerName.trim()) return;
    try {
      const customer = await api<Customer>("/api/v1/customers", { method: "POST", body: JSON.stringify({ name: customerName, phone: customerPhone || undefined }) });
      setCustomers((current) => [...current, customer]);
      setCustomerId(customer.id);
      setCustomerDialog(false);
      setCustomerName("");
      setCustomerPhone("");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Failed to create customer.");
    }
  }

  async function completeSale() {
    if (!cart.length) return;
    if (paymentMethod === "CREDIT" && !customerId) {
      setStatus("Select a customer for a credit sale.");
      setConfirmOpen(false);
      return;
    }
    if (paymentMethod !== "CREDIT" && (Number(amountPaid) || 0) < total && paymentMethod === "CASH") {
      setStatus("Amount received is lower than the sale total.");
      setConfirmOpen(false);
      return;
    }
    try {
      await api("/api/v1/sales", {
        method: "POST",
        body: JSON.stringify({
          customerId: customerId || undefined,
          discount: discountAmount,
          paymentMethod,
          amountPaid: paymentMethod === "CREDIT" ? Number(amountPaid) || 0 : total,
          reference: reference || undefined,
          items: cart.map((line) => ({ productId: line.productId, quantity: line.quantity, unitPrice: line.unitPrice })),
        }),
      });
      setCart([]);
      setCustomerId("");
      setPaymentMethod("CASH");
      setAmountPaid("");
      setReference("");
      setDiscount("0");
      setConfirmOpen(false);
      setStatus("Sale completed successfully.");
      await load();
    } catch (error) {
      setConfirmOpen(false);
      setStatus(error instanceof Error ? error.message : "Failed to complete sale.");
    }
  }

  return (
    <Workspace title="Sales" subtitle="Point of Sale" description="Build and complete a sales transaction." current="/sales">
      <Status message={status} />
      <FeatureMetrics items={[
        { label: "Available products", value: String(availableProducts.length), detail: "Matching current filters", icon: <PackageSearch /> },
        { label: "Items in sale", value: String(cartItemCount), detail: "Current cart quantity", icon: <Plus />, tone: "lime" },
        { label: "Current total", value: money(total), detail: "Including current discount", icon: <ReceiptText /> },
        { label: "Recent sales", value: String(sales.length), detail: "Loaded in transaction history", icon: <Users /> },
      ]} />
      <div className="pos-workspace">
        <section className="pos-discovery">
          <div className="pos-toolbar">
            <SearchInput value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search product or SKU" buttonLabel="Search products" />
            <div className="pos-price-tabs" role="group" aria-label="Price type">
              {(["RETAIL", "WHOLESALE"] as const).map((type) => (
                <button type="button" key={type} className={priceType === type ? "active" : ""} onClick={() => setPriceType(type)}>{type === "RETAIL" ? "Retail" : "Wholesale"}</button>
              ))}
            </div>
          </div>
          <div className="pos-category-row">
            <button type="button" className={!category ? "active" : ""} onClick={() => setCategory("")}>All</button>
            {categories.map((item) => <button type="button" key={item.id} className={category === item.id ? "active" : ""} onClick={() => setCategory(item.id)}>{item.name}</button>)}
          </div>
          {loading ? <div className="pos-empty">Loading products...</div> : (
            <div className="pos-product-grid">
              {availableProducts.map((product) => (
                <button type="button" className="pos-product" key={product.id} onClick={() => addProduct(product)}>
                  <div className="pos-product-icon"><PackageSearch size={22} /></div>
                  <strong>{product.name}</strong>
                  <span>{product.sku || "No SKU"} · {Number(product.quantity)} available</span>
                  <b>{money(priceFor(product))}</b>
                  <Plus size={16} className="pos-product-add" />
                </button>
              ))}
              {!availableProducts.length && <div className="pos-empty">No available products match this view.</div>}
            </div>
          )}
        </section>

        <aside className="pos-sale">
          <CardHeader className="pos-sale-header">
            <div><CardTitle>Current sale</CardTitle><p>{cart.length} item{cart.length === 1 ? "" : "s"} in cart</p></div>
            <Button variant="ghost" size="sm" onClick={() => setCart([])} disabled={!cart.length}>Clear</Button>
          </CardHeader>

          <div className="pos-customer">
            <div className="pos-customer-label"><UserRound size={16} /><span>Customer</span></div>
            <NativeSelect value={customerId} onChange={(event) => setCustomerId(event.target.value)}>
              <option value="">Walk-in customer</option>
              {customers.map((customer) => <option value={customer.id} key={customer.id}>{customer.name}{customer.outstandingDebt ? ` · debt ${money(customer.outstandingDebt)}` : ""}</option>)}
            </NativeSelect>
            <Button variant="outline" size="sm" onClick={() => setCustomerDialog(true)}><Users size={15} /> New</Button>
          </div>
          {selectedCustomer && <div className="pos-customer-meta">{selectedCustomer.phone || "No phone"} · Outstanding {money(selectedCustomer.outstandingDebt)}</div>}

          <div className="pos-cart">
            {cart.map((line) => {
              const product = products.find((item) => item.id === line.productId)!;
              return (
                <div className="pos-cart-line" key={line.productId}>
                  <div className="pos-cart-info"><strong>{product.name}</strong><span>{money(line.unitPrice)} each</span></div>
                  <div className="pos-qty">
                    <button type="button" aria-label={`Decrease ${product.name}`} onClick={() => updateLine(line.productId, { quantity: Math.max(1, line.quantity - 1) })}><Minus size={13} /></button>
                    <Input aria-label={`${product.name} quantity`} type="number" min="1" max={Number(product.quantity)} value={line.quantity} onChange={(event) => updateLine(line.productId, { quantity: Math.max(1, Math.min(Number(product.quantity), Number(event.target.value) || 1)) })} />
                    <button type="button" aria-label={`Increase ${product.name}`} onClick={() => updateLine(line.productId, { quantity: Math.min(Number(product.quantity), line.quantity + 1) })}><Plus size={13} /></button>
                  </div>
                  <strong className="pos-line-total">{money(line.quantity * line.unitPrice)}</strong>
                  <button type="button" className="pos-remove" aria-label={`Remove ${product.name}`} onClick={() => setCart((current) => current.filter((item) => item.productId !== line.productId))}><Trash2 size={15} /></button>
                </div>
              );
            })}
            {!cart.length && <div className="pos-cart-empty"><ReceiptText size={26} /><strong>No items yet</strong><span>Select products to start this sale.</span></div>}
          </div>

          <div className="pos-payment">
            <Label htmlFor="pos-payment-method">Payment method</Label>
            <NativeSelect id="pos-payment-method" value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}>
              <option value="CASH">Cash</option>
              <option value="CREDIT">Credit</option>
              <option value="MOBILE_MONEY">Mobile Money</option>
              <option value="BANK_TRANSFER">Bank transfer</option>
            </NativeSelect>
            {paymentMethod !== "CREDIT" && <div className="form-field"><Label htmlFor="pos-paid">Amount received / paid</Label><Input id="pos-paid" type="number" min="0" step="0.01" value={amountPaid} onChange={(event) => setAmountPaid(event.target.value)} placeholder={String(total)} /></div>}
            {paymentMethod === "CREDIT" && <div className="form-field"><Label htmlFor="pos-credit-paid">Initial payment</Label><Input id="pos-credit-paid" type="number" min="0" step="0.01" value={amountPaid} onChange={(event) => setAmountPaid(event.target.value)} /></div>}
            {(paymentMethod === "MOBILE_MONEY" || paymentMethod === "BANK_TRANSFER") && <div className="form-field"><Label htmlFor="pos-reference">Payment reference</Label><Input id="pos-reference" value={reference} onChange={(event) => setReference(event.target.value)} /></div>}
            <div className="form-field"><Label htmlFor="pos-discount">Discount</Label><Input id="pos-discount" type="number" min="0" step="0.01" value={discount} onChange={(event) => setDiscount(event.target.value)} /></div>
          </div>

          <div className="pos-summary">
            <div><span>Subtotal</span><strong>{money(subtotal)}</strong></div>
            <div><span>Discount</span><strong>-{money(discountAmount)}</strong></div>
            <div className="pos-total"><span>Total</span><strong>{money(total)}</strong></div>
            {paymentMethod === "CASH" && <div><span>Change</span><strong>{money(change)}</strong></div>}
            {paymentMethod === "CREDIT" && <div><span>Remaining credit</span><strong>{money(balance)}</strong></div>}
          </div>
          <Button className="pos-complete" disabled={!cart.length} onClick={() => setConfirmOpen(true)}>Complete sale</Button>
        </aside>
      </div>

      <Dialog open={customerDialog} onOpenChange={setCustomerDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>New customer</DialogTitle><DialogDescription>Add a customer without leaving this sale.</DialogDescription></DialogHeader>
          <div className="form-grid"><div className="form-field"><Label htmlFor="quick-customer-name">Name</Label><Input id="quick-customer-name" value={customerName} onChange={(event) => setCustomerName(event.target.value)} /></div><div className="form-field"><Label htmlFor="quick-customer-phone">Phone</Label><Input id="quick-customer-phone" value={customerPhone} onChange={(event) => setCustomerPhone(event.target.value)} /></div></div>
          <DialogFooter><Button variant="outline" onClick={() => setCustomerDialog(false)}>Cancel</Button><Button onClick={createCustomer}>Add customer</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Confirm sale</DialogTitle><DialogDescription>Stock will update after successful transaction save.</DialogDescription></DialogHeader>
          <div className="report-list">
            <div className="report-row"><span>Items</span><strong>{cart.reduce((sum, line) => sum + line.quantity, 0)}</strong></div>
            <div className="report-row"><span>Total</span><strong>{money(total)}</strong></div>
            <div className="report-row"><span>Payment</span><strong>{paymentMethod}</strong></div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setConfirmOpen(false)}>Back</Button><Button onClick={completeSale}>Confirm & complete</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Card className="pos-history">
        <CardHeader className="card-panel-header"><CardTitle>Recent sales</CardTitle></CardHeader>
        <CardContent className="card-panel-body">
          {sales.slice(0, 8).map((sale) => <div className="pos-history-row" key={sale.id}><strong>{sale.saleNumber}</strong><span>{sale.customer?.name || "Walk-in"} · {sale.items.length} items</span><b>{money(sale.total)}</b></div>)}
          {!sales.length && <div className="pos-empty">No sales yet.</div>}
        </CardContent>
      </Card>
    </Workspace>
  );
}
