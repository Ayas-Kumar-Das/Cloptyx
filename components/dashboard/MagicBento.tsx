"use client";

import type { HTMLAttributes } from "react";
import { BentoGrid } from "@/components/kokonutui/bento-grid";
import { cn } from "@/lib/utils";

export function MagicBento({
  children,
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <BentoGrid
      className={cn("magic-bento-grid", className)}
      {...props}
    >
      {children}
    </BentoGrid>
  );
}
