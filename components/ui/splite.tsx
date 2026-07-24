"use client";

import { lazy, Suspense } from "react";
import { cn } from "@/lib/utils";

const Spline = lazy(() => import("@splinetool/react-spline"));

type SplineSceneProps = {
  scene: string;
  className?: string;
  fallback?: React.ReactNode;
  onLoad?: () => void;
};

export function SplineScene({ scene, className, fallback, onLoad }: SplineSceneProps) {
  return (
    <Suspense fallback={fallback}>
      <Spline
        scene={scene}
        className={cn("size-full", className)}
        onLoad={onLoad}
      />
    </Suspense>
  );
}
