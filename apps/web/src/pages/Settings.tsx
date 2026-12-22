import { useEffect, useState } from "react";
import { Building2, ShieldCheck, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import Workspace, { Status } from "../components/Workspace";
import { EmptyState, LoadingRows } from "../components/Feedback";
import { api } from "../lib/api";
import { FeatureMetrics } from "../components/ui/feature-metrics";

type Business = { id: string; name: string; timezone: string };
type Member = { id: string; role: string; user: { name: string; email: string } };

export default function Settings() {
  const [business, setBusiness] = useState<Business | null>(null);
  const [role, setRole] = useState("");
  const [members, setMembers] = useState<Member[]>([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void (async () => {
      try {
        const current = await api<{ business: Business; role: string }>("/api/v1/businesses/current");
        setBusiness(current.business);
        setRole(current.role);
        try {
          const memberData = await api<Member[]>(`/api/v1/businesses/${current.business.id}/members`);
          setMembers(memberData);
        } catch {
          // Member directory requires members.read; absence is handled truthfully below.
        }
      } catch (error) {
        setStatus(error instanceof Error ? error.message : "Failed to load settings.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <Workspace
      title="Settings"
      subtitle="Settings"
      description="Business information, your role, and configured team members."
      current="/settings"
    >
      <Status message={status} />
      {loading ? <Card className="card-panel"><LoadingRows rows={3} columns={2} /></Card> : (
        <>
        <FeatureMetrics items={[
          { label: "Business", value: business?.name ?? "—", detail: "Current workspace", icon: <Building2 />, tone: "lime" },
          { label: "Your role", value: role || "—", detail: "Access level for this account", icon: <ShieldCheck /> },
          { label: "Team members", value: String(members.length), detail: "Visible to your role", icon: <Users /> },
          { label: "Timezone", value: business?.timezone ?? "—", detail: "Used for business records", icon: <Building2 /> },
        ]} />
        <div className="content-grid">
          <Card className="card-panel">
            <CardHeader className="card-panel-header"><CardTitle className="card-title">Business information</CardTitle></CardHeader>
            <CardContent className="card-panel-body">
              <div className="report-list">
                <div className="report-row"><span>Business name</span><strong>{business?.name ?? "—"}</strong></div>
                <div className="report-row"><span>Timezone</span><strong>{business?.timezone ?? "—"}</strong></div>
                <div className="report-row"><span>Your role</span><strong>{role || "—"}</strong></div>
                <div className="report-row"><span>ID</span><strong className="text-xs">{business?.id ?? "—"}</strong></div>
              </div>
            </CardContent>
          </Card>

          <Card className="card-panel">
            <CardHeader className="card-panel-header"><CardTitle className="card-title">Business users</CardTitle></CardHeader>
            <CardContent className="card-panel-body">
              {members.length ? (
                <div className="report-list">
                  {members.map((m) => (
                    <div className="report-row" key={m.id}>
                      <span>{m.user.name} <small style={{ color: "hsl(var(--muted-foreground))" }}>({m.user.email})</small></span>
                      <strong>{m.role}</strong>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState title="User list unavailable" description="Viewing members requires the appropriate business permission." />
              )}
            </CardContent>
          </Card>
        </div>
        </>
      )}
    </Workspace>
  );
}
