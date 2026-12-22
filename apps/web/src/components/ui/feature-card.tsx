import type { ReactNode } from "react";
import { cn } from "../../lib/utils";

/*
 * From Uiverse.io by eslam-hany - https://uiverse.io/eslam-hany/nasty-zebra-54
 * MIT License, Copyright (c) eslam-hany (Eslam Hany)
 * TIJA-scoped corner reveal adaptation.
 */

export default function FeatureCard({
  icon,
  title,
  children,
  className,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <article className={cn("tija-feature-card", className)}>
      <div className="tija-feature-card-content">
        <span className="tija-feature-card-icon">{icon}</span>
        <h3>{title}</h3>
        <p>{children}</p>
      </div>
      <div className="tija-feature-card-reveal" aria-hidden="true">
        <span>{title}</span>
      </div>
    </article>
  );
}
