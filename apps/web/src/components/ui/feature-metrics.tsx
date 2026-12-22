import type { ReactNode } from "react";
import { Card } from "./card";

export type FeatureMetric = {
  label: string;
  value: string;
  detail: string;
  icon: ReactNode;
  tone?: "lime" | "warning";
};

export function FeatureMetrics({ items }: { items: FeatureMetric[] }) {
  return (
    <section className="feature-metrics-grid" aria-label="Page summary">
      {items.map((item) => (
        <Card className={`feature-metric${item.tone ? ` feature-metric-${item.tone}` : ""}`} key={item.label}>
          <div className="feature-metric-heading">
            <span>{item.label}</span>
            <span className="feature-metric-icon" aria-hidden="true">{item.icon}</span>
          </div>
          <strong>{item.value}</strong>
          <small>{item.detail}</small>
        </Card>
      ))}
    </section>
  );
}
