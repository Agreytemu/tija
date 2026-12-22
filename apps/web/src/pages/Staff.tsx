import { useEffect, useState, type FormEvent } from "react";
import { Check, Shield, Trash2, UserPlus, Users } from "lucide-react";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../components/ui/dialog";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import Workspace, { Status } from "../components/Workspace";
import { EmptyState, LoadingRows } from "../components/Feedback";
import { FeatureMetrics } from "../components/ui/feature-metrics";
import { api } from "../lib/api";

type RoleOption = {
  role: string;
  label: string;
  description: string;
  permissions: string[];
};

type StaffMember = {
  id: string;
  userId: string;
  role: string;
  createdAt: string;
  user: { id: string; name: string; email: string };
};

type CurrentBusiness = {
  business: { id: string; name: string; businessType: "RETAIL" | "WHOLESALE" };
  user: { id: string; name: string; email: string };
  role: string;
};

const accessLabels: Record<string, string> = {
  "products.read": "View products",
  "products.write": "Manage products",
  "stock.read": "View stock",
  "stock.write": "Adjust stock",
  "sales.read": "View sales",
  "sales.write": "Record sales",
  "customers.read": "View customers",
  "customers.write": "Manage customers",
  "purchases.read": "View purchases",
  "purchases.write": "Record purchases",
  "expenses.read": "View expenses",
  "expenses.write": "Record expenses",
  "reports.read": "View reports",
  "members.read": "View staff",
};

function roleLabel(role: string, roles: RoleOption[]) {
  return roles.find((option) => option.role === role)?.label ?? role.replaceAll("_", " ").toLowerCase();
}

export default function Staff() {
  const [business, setBusiness] = useState<CurrentBusiness["business"] | null>(null);
  const [currentUserId, setCurrentUserId] = useState("");
  const [currentRole, setCurrentRole] = useState("");
  const [members, setMembers] = useState<StaffMember[]>([]);
  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [roleDrafts, setRoleDrafts] = useState<Record<string, string>>({});
  const [email, setEmail] = useState("");
  const [newRole, setNewRole] = useState("CASHIER");
  const [status, setStatus] = useState("");
  const [statusTone, setStatusTone] = useState<"error" | "info">("error");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<StaffMember | null>(null);

  async function loadStaff() {
    const current = await api<CurrentBusiness>("/api/v1/businesses/current");
    setBusiness(current.business);
    setCurrentUserId(current.user.id);
    setCurrentRole(current.role);
    const [memberData, roleData] = await Promise.all([
      api<StaffMember[]>(`/api/v1/businesses/${current.business.id}/members`),
      api<RoleOption[]>(`/api/v1/businesses/${current.business.id}/member-roles`),
    ]);
    setMembers(memberData);
    setRoles(roleData);
    setRoleDrafts(Object.fromEntries(memberData.map((member) => [member.id, member.role])));
  }

  useEffect(() => {
    void loadStaff()
      .catch((error: unknown) => setStatus(error instanceof Error ? error.message : "Could not load staff access."))
      .finally(() => setLoading(false));
  }, []);

  const isOwner = currentRole === "OWNER";
  const nonOwnerCount = members.filter((member) => member.role !== "OWNER").length;
  const managerCount = members.filter((member) => member.role === "MANAGER").length;

  async function addStaff(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!business) return;
    setSaving(true);
    setStatus("");
    try {
      await api(`/api/v1/businesses/${business.id}/members`, {
        method: "POST",
        body: JSON.stringify({ email: email.trim(), role: newRole }),
      });
      await loadStaff();
      setEmail("");
      setNewRole("CASHIER");
      setAddOpen(false);
      setStatusTone("info");
      setStatus("Staff access added. The selected role is now active for that account.");
    } catch (error) {
      setStatusTone("error");
      setStatus(error instanceof Error ? error.message : "Could not add this staff member.");
    } finally {
      setSaving(false);
    }
  }

  async function saveRole(member: StaffMember) {
    if (!business) return;
    const role = roleDrafts[member.id];
    if (!role || role === member.role) return;
    setSaving(true);
    setStatus("");
    try {
      await api(`/api/v1/businesses/${business.id}/members/${member.id}`, {
        method: "PATCH",
        body: JSON.stringify({ role }),
      });
      await loadStaff();
      setStatusTone("info");
      setStatus(`${member.user.name}'s role was updated to ${roleLabel(role, roles)}.`);
    } catch (error) {
      setStatusTone("error");
      setStatus(error instanceof Error ? error.message : "Could not update this role.");
    } finally {
      setSaving(false);
    }
  }

  async function removeStaff() {
    if (!business || !removeTarget) return;
    setSaving(true);
    setStatus("");
    try {
      await api(`/api/v1/businesses/${business.id}/members/${removeTarget.id}`, { method: "DELETE" });
      setMembers((current) => current.filter((member) => member.id !== removeTarget.id));
      setRemoveTarget(null);
      setStatusTone("info");
      setStatus(`${removeTarget.user.name} no longer has access to this business.`);
    } catch (error) {
      setStatusTone("error");
      setStatus(error instanceof Error ? error.message : "Could not remove this staff member.");
    } finally {
      setSaving(false);
    }
  }

  const selectedRole = roles.find((role) => role.role === newRole);

  return (
    <Workspace
      title="Staff access"
      subtitle="Team"
      description="Choose a role for each account and control what it can access in this business."
      current="/staff"
      action={isOwner ? <Button onClick={() => setAddOpen(true)}><UserPlus size={16} /> Add staff</Button> : undefined}
    >
      <Status message={status} tone={statusTone} />
      {loading ? (
        <Card className="card-panel"><LoadingRows rows={3} columns={3} /></Card>
      ) : (
        <>
          <FeatureMetrics items={[
            { label: "Team accounts", value: String(members.length), detail: "People linked to this business", icon: <Users />, tone: "lime" },
            { label: "Staff accounts", value: String(nonOwnerCount), detail: "Non-owner access", icon: <Shield /> },
            { label: "Managers", value: String(managerCount), detail: "Assigned manager role", icon: <Users /> },
            { label: "Business type", value: business?.businessType === "WHOLESALE" ? "Wholesale" : "Retail", detail: "Role presets support both", icon: <Shield /> },
          ]} />

          <div className="staff-page-grid">
            <Card className="card-panel staff-members-card">
              <CardHeader className="card-panel-header">
                <CardTitle className="card-title">Business team <span className="count-pill">{members.length}</span></CardTitle>
              </CardHeader>
              <CardContent className="card-panel-body flush">
                {members.length ? (
                  <div className="staff-member-list">
                    {members.map((member) => {
                      const canEdit = isOwner && member.role !== "OWNER" && member.userId !== currentUserId;
                      const changed = roleDrafts[member.id] !== member.role;
                      return (
                        <article className="staff-member-row" key={member.id}>
                          <div className="staff-member-identity">
                            <span className="staff-avatar">{member.user.name.slice(0, 1).toUpperCase()}</span>
                            <div><strong>{member.user.name}{member.userId === currentUserId && <small className="staff-you-label">You</small>}</strong><span>{member.user.email}</span></div>
                          </div>
                          <div className="staff-member-access">
                            {canEdit ? (
                              <>
                                <Select value={roleDrafts[member.id] ?? member.role} onValueChange={(value) => setRoleDrafts((drafts) => ({ ...drafts, [member.id]: value }))}>
                                  <SelectTrigger aria-label={`Role for ${member.user.name}`} className="staff-role-select"><SelectValue /></SelectTrigger>
                                  <SelectContent>
                                    {roles.map((role) => <SelectItem key={role.role} value={role.role}>{role.label}</SelectItem>)}
                                  </SelectContent>
                                </Select>
                                <Button size="sm" disabled={!changed || saving} onClick={() => void saveRole(member)}><Check size={14} /> Save</Button>
                                <button type="button" className="staff-remove-button" aria-label={`Remove ${member.user.name}`} title="Remove staff access" onClick={() => setRemoveTarget(member)}><Trash2 size={16} /></button>
                              </>
                            ) : (
                              <span className={`staff-role-badge${member.role === "OWNER" ? " is-owner" : ""}`}>{roleLabel(member.role, roles)}</span>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ) : <EmptyState icon={<Users size={24} />} title="No team accounts found" description="Add an existing TIJA account to give it access to this business." />}
              </CardContent>
            </Card>

            <Card className="card-panel staff-role-guide">
              <CardHeader className="card-panel-header"><CardTitle className="card-title">Suggested roles</CardTitle></CardHeader>
              <CardContent className="card-panel-body staff-role-guide-content">
                <p className="staff-role-note">These presets work for both retail and wholesale shops; they describe staff responsibilities, not the type of business.</p>
                {roles.map((role) => (
                  <section className="staff-role-guide-item" key={role.role}>
                    <div><strong>{role.label}</strong><p>{role.description}</p></div>
                    <div className="staff-permission-tags">
                      {role.permissions.map((permission) => <span key={permission}>{accessLabels[permission] ?? permission}</span>)}
                    </div>
                  </section>
                ))}
              </CardContent>
            </Card>
          </div>
        </>
      )}

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add staff access</DialogTitle>
            <DialogDescription>Link a registered TIJA account and choose the access it needs for this business.</DialogDescription>
          </DialogHeader>
          <form className="form-grid" onSubmit={(event) => void addStaff(event)}>
            <div className="form-field">
              <Label htmlFor="staff-email">Staff account email</Label>
              <Input id="staff-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" required />
              <small className="staff-form-help">The person must register with this email before you can add them.</small>
            </div>
            <div className="form-field">
              <Label htmlFor="staff-role">Access role</Label>
              <Select value={newRole} onValueChange={setNewRole}>
                <SelectTrigger id="staff-role"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {roles.map((role) => <SelectItem key={role.role} value={role.role}>{role.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            {selectedRole && (
              <div className="staff-selected-role">
                <strong>{selectedRole.label}</strong>
                <span>{selectedRole.description}</span>
                <div className="staff-permission-tags">{selectedRole.permissions.map((permission) => <span key={permission}>{accessLabels[permission] ?? permission}</span>)}</div>
              </div>
            )}
            <DialogFooter style={{ gridColumn: "1 / -1" }}>
              <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving || !roles.length}><UserPlus size={15} /> Add staff</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(removeTarget)} onOpenChange={(open) => { if (!open) setRemoveTarget(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove staff access?</DialogTitle>
            <DialogDescription>{removeTarget?.user.name} will immediately lose access to {business?.name ?? "this business"}. Their TIJA account and its access to any other businesses will remain unchanged.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" disabled={saving} onClick={() => setRemoveTarget(null)}>Cancel</Button>
            <Button disabled={saving} onClick={() => void removeStaff()}><Trash2 size={15} /> Remove access</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Workspace>
  );
}
