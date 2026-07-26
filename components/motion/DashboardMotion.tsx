"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useRef } from "react";

gsap.registerPlugin(useGSAP);

export function DashboardMotion({ children, motionKey }: { children: React.ReactNode; motionKey: string }) {
  const scope = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const root = scope.current;
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const heading = root.querySelector<HTMLElement>("[data-motion-heading]");
    const metrics = [...root.querySelectorAll<HTMLElement>(".metric-card")];
    const visualPanels = [...root.querySelectorAll<HTMLElement>("[data-scroll-card]")];

    if (heading?.isConnected) gsap.fromTo(heading, { autoAlpha: 0.78, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.28, ease: "power2.out" });
    if (metrics.length) gsap.fromTo(metrics, { autoAlpha: 0.78, y: 8, scale: 0.99 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.26, stagger: 0.018, ease: "power2.out" });
    if (visualPanels.length) gsap.fromTo(visualPanels, { autoAlpha: 0.82, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.3, stagger: 0.025, ease: "power2.out" });
  }, { scope, dependencies: [motionKey], revertOnUpdate: true });

  return <div ref={scope}>{children}</div>;
}
