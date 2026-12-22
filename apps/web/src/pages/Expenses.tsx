import { useEffect, useMemo, useState, type FormEvent } from "react";
import { CircleDollarSign, Plus, Search, Tags } from "lucide-react";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import Workspace, { Status } from "../components/Workspace";
import { EmptyState, LoadingRows } from "../components/Feedback";
import { api, money } from "../lib/api";
import useDateFilter from "../hooks/use-date-filter";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../components/ui/dialog";
import { Label } from "../components/ui/label";
import { NativeSelect } from "../components/ui/native-select";
import { FeatureMetrics } from "../components/ui/feature-metrics";

type ExpenseCategory = { id: string; name: string };
type Expense = { id: string; expenseCategory: ExpenseCategory; amount: string; description?: string | null; expenseDate: string };
type ExpenseCategoryResponse = { categories: ExpenseCategory[]; canManage: boolean };

export default function Expenses() {
  const { range } = useDateFilter();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [expenseCategories, setExpenseCategories] = useState<ExpenseCategory[]>([]);
  const [canManageTypes, setCanManageTypes] = useState(false);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showTypeManager, setShowTypeManager] = useState(false);
  const [search, setSearch] = useState("");
  const [typeName, setTypeName] = useState("");
  const [form, setForm] = useState({ expenseCategoryId: "", amount: "", description: "" });

  async function load() {
    try {
      const [expenseData, categoryData] = await Promise.all([
        api<Expense[]>(`/api/v1/expenses?from=${encodeURIComponent(range.start)}&to=${encodeURIComponent(range.end)}`),
        api<ExpenseCategoryResponse>("/api/v1/expense-categories"),
      ]);
      setExpenses(expenseData);
      setExpenseCategories(categoryData.categories);
      setCanManageTypes(categoryData.canManage);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Failed to load expenses.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, [range.start, range.end]);

  async function create(event: FormEvent) {
    event.preventDefault();
    setStatus("");
    try {
      await api("/api/v1/expenses", {
        method: "POST",
        body: JSON.stringify({ ...form, description: form.description || undefined }),
      });
      setForm({ expenseCategoryId: "", amount: "", description: "" });
      setShowForm(false);
      await load();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Failed to record expense.");
    }
  }

  async function createExpenseType(event: FormEvent) {
    event.preventDefault();
    setStatus("");
    try {
      const category = await api<ExpenseCategory>("/api/v1/expense-categories", {
        method: "POST",
        body: JSON.stringify({ name: typeName }),
      });
      setTypeName("");
      setExpenseCategories((current) => [...current, category].sort((left, right) => left.name.localeCompare(right.name)));
      setForm((current) => ({ ...current, expenseCategoryId: category.id }));
      setStatus("Expense type created.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Failed to create expense type.");
    }
  }

  const filtered = useMemo(() => expenses.filter((expense) =>
    `${expense.expenseCategory.name} ${expense.description ?? ""}`.toLowerCase().includes(search.toLowerCase()),
  ), [expenses, search]);
  const total = filtered.reduce((sum, expense) => sum + Number(expense.amount), 0);

  return (
    <Workspace
      title="Expenses"
      subtitle="Expenses"
      description="Record operating expenses clearly."
      current="/expenses"
      action={
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {canManageTypes && <Button variant="outline" onClick={() => setShowTypeManager(true)}><Tags size={16} /> Expense types</Button>}
          <Button onClick={() => setShowForm(true)}><Plus size={16} /> New expense</Button>
        </div>
      }
    >
      <Status message={status} />
      <FeatureMetrics items={[
        { label: "Expense records", value: String(expenses.length), detail: "In the selected date range", icon: <CircleDollarSign />, tone: "lime" },
        { label: "Total expenses", value: money(total), detail: "Matching current filters", icon: <CircleDollarSign /> },
        { label: "Expense types", value: String(expenseCategories.length), detail: "Configured by the owner", icon: <Tags /> },
        { label: "Average expense", value: money(filtered.length ? total / filtered.length : 0), detail: "Per matching record", icon: <Search /> },
      ]} />

      <Dialog open={showTypeManager} onOpenChange={setShowTypeManager}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Manage expense types</DialogTitle>
            <DialogDescription>Create the expense choices that staff will use when recording expenses.</DialogDescription>
          </DialogHeader>
          <div className="report-list">
            {expenseCategories.map((category) => (
              <div className="report-row" key={category.id}><span>{category.name}</span></div>
            ))}
            {!expenseCategories.length && <p>No expense types yet. Create the first one below.</p>}
          </div>
          <form className="form-grid" onSubmit={createExpenseType}>
            <div className="form-field">
              <Label htmlFor="expense-type-name">New expense type</Label>
              <Input id="expense-type-name" value={typeName} onChange={(event) => setTypeName(event.target.value)} minLength={2} maxLength={80} required />
            </div>
            <DialogFooter>
              <Button type="submit"><Plus size={16} /> Create type</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record expense</DialogTitle>
            <DialogDescription>Select an expense type created by the business owner.</DialogDescription>
          </DialogHeader>
          {!expenseCategories.length ? (
            <>
              <p>No expense types are available. Ask the business owner to create an expense type first.</p>
              <DialogFooter><Button variant="outline" onClick={() => setShowForm(false)}>Close</Button></DialogFooter>
            </>
          ) : (
            <form className="form-grid" onSubmit={create}>
              <div className="form-field">
                <Label htmlFor="expense-category">Expense type</Label>
                <NativeSelect
                  id="expense-category"
                  value={form.expenseCategoryId}
                  onChange={(event) => setForm({ ...form, expenseCategoryId: event.target.value })}
                  required
                >
                  <option value="" disabled>Select an expense type</option>
                  {expenseCategories.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}
                </NativeSelect>
              </div>
              <div className="form-field">
                <Label htmlFor="expense-amount">Amount</Label>
                <Input id="expense-amount" type="number" step="0.01" min="0.01" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} required />
              </div>
              <div className="form-field" style={{ gridColumn: "1 / -1" }}>
                <Label htmlFor="expense-description">Description</Label>
                <Input id="expense-description" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
              </div>
              <DialogFooter style={{ gridColumn: "1 / -1" }}>
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
                <Button type="submit">Save expense</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Card className="card-panel">
        <CardHeader className="card-panel-header">
          <CardTitle className="card-title">All expenses <span className="count-pill">{expenses.length}</span> · <span className="num">{money(total)}</span></CardTitle>
          <div className="table-search"><Search size={15} /><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search expenses..." aria-label="Search expenses" /></div>
        </CardHeader>
        <CardContent className="card-panel-body flush">
          {loading ? <LoadingRows rows={3} columns={3} /> : (
            <div className="data-table-wrap"><table className="data-table">
              <thead><tr><th>Expense type</th><th>Description</th><th className="num">Amount</th><th>Date</th></tr></thead>
              <tbody>
                {filtered.map((expense) => (
                  <tr key={expense.id}>
                    <td><strong>{expense.expenseCategory.name}</strong></td>
                    <td className="cell-wrap">{expense.description || "—"}</td>
                    <td className="num">{money(expense.amount)}</td>
                    <td>{new Date(expense.expenseDate).toLocaleDateString("en-TZ")}</td>
                  </tr>
                ))}
                {!filtered.length && <tr><td colSpan={4}><EmptyState icon={<CircleDollarSign size={24} />} title={search ? "No matching expenses" : "No expenses yet"} description={search ? "Change your search terms." : "Recorded expenses will appear here."} /></td></tr>}
              </tbody>
            </table></div>
          )}
        </CardContent>
      </Card>
    </Workspace>
  );
}
