import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/utils";

/*
 * From Uiverse.io by Sergestra - https://uiverse.io/Sergestra/angry-dragonfly-60
 * MIT License, Copyright (c) Sergestra (Sergio Estrada)
 */

const buttonVariants = cva(
  "tija-sergestra-button [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "",
        destructive: "tija-sergestra-destructive",
        outline: "tija-sergestra-outline",
        secondary: "tija-sergestra-secondary",
        ghost: "tija-sergestra-ghost",
        link: "tija-sergestra-link",
      },
      size: {
        default: "",
        sm: "tija-sergestra-sm",
        lg: "tija-sergestra-lg",
        icon: "tija-sergestra-icon",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, children, ...props }, ref) => {
    if (asChild) {
      return (
        <button
          className={cn(buttonVariants({ variant, size, className }), "tija-sergestra-as-child")}
          ref={ref}
          {...props}
        >
          <span className="tija-sergestra-panel tija-sergestra-panel-front">
            <span>{children}</span>
            <span aria-hidden="true">→</span>
          </span>
          <span className="tija-sergestra-panel tija-sergestra-panel-back" aria-hidden="true">
            <span>{children}</span>
            <span>✓</span>
          </span>
        </button>
      );
    }

    return (
      <button
        type={props.type ?? "button"}
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      >
        <span className="tija-sergestra-panel tija-sergestra-panel-front">
          <span>{children}</span>
          <span aria-hidden="true">→</span>
        </span>
        <span className="tija-sergestra-panel tija-sergestra-panel-back" aria-hidden="true">
          <span>{children}</span>
          <span>✓</span>
        </span>
      </button>
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
