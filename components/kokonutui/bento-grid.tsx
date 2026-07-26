"use client";

/**
 * Adapted from Kokonut UI Bento Grid.
 * https://kokonutui.com
 * MIT License
 */

import type { ComponentPropsWithoutRef, ElementType, ReactNode } from "react";
import { cn } from "@/lib/utils";

type BentoGridProps = ComponentPropsWithoutRef<"div"> & {
  compact?: boolean;
};

export function BentoGrid({ className, compact = false, ...props }: BentoGridProps) {
  return (
    <div
      className={cn("kokonut-bento-grid", compact && "is-compact", className)}
      {...props}
    />
  );
}

type BentoGridItemProps<T extends ElementType = "article"> = {
  as?: T;
  children: ReactNode;
  className?: string;
  size?: "xs" | "sm" | "md" | "lg" | "wide";
};

export function BentoGridItem<T extends ElementType = "article">({
  as,
  children,
  className,
  size = "sm",
}: BentoGridItemProps<T>) {
  const Component = as ?? "article";
  return (
    <Component className={cn("kokonut-bento-item", `is-${size}`, className)}>
      {children}
    </Component>
  );
}
