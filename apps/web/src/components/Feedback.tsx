import type { ReactNode } from "react";
import { AlertCircle, Info, TriangleAlert } from "lucide-react";

export type NoticeTone = "error" | "warning" | "info";

export function Notice({ message, tone = "error" }: { message: string; tone?: NoticeTone }) {
  if (!message) return null;
  const Icon = tone === "error" ? AlertCircle : tone === "warning" ? TriangleAlert : Info;
  return (
    <div className={`notice notice-${tone}`} role={tone === "error" ? "alert" : "status"}>
      <Icon size={17} />
      <div>{message}</div>
    </div>
  );
}

export function LoadingRows({ rows = 4, columns = 4 }: { rows?: number; columns?: number }) {
  return (
    <div className="card-panel-body" aria-busy="true" aria-label="Inapakia data">
      <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
        {Array.from({ length: rows * columns }).map((_, i) => (
          <div className="skeleton-line" key={i} style={{ width: `${70 + ((i * 13) % 30)}%` }} />
        ))}
      </div>
    </div>
  );
}

export function EmptyState({ icon, title, description }: { icon?: ReactNode; title: string; description?: string }) {
  return (
    <div className="empty-cell">
      {icon}
      <strong className="block text-foreground">{title}</strong>
      {description && <span className="mt-1 block text-xs">{description}</span>}
    </div>
  );
}
