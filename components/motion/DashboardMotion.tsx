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

    if (heading?.isConnected) gsap.fromTo(heading, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: "power3.out" });
    if (metrics.length) gsap.fromTo(metrics, { autoAlpha: 0, y: 20, scale: 0.96 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.72, stagger: 0.07, ease: "power3.out", delay: 0.08 });

    gsap.set(visualPanels, { autoAlpha: 0.45, y: 28, scale: 0.98 });
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting || !(entry.target instanceof HTMLElement) || !entry.target.isConnected) return;
        observer.unobserve(entry.target);
        gsap.to(entry.target, { autoAlpha: 1, y: 0, scale: 1, duration: 0.78, ease: "power3.out", overwrite: "auto" });
      });
    }, { root: document.querySelector("#main-content"), rootMargin: "0px 0px -8% 0px", threshold: 0.08 });

    visualPanels.forEach((panel) => observer.observe(panel));
    return () => observer.disconnect();
  }, { scope, dependencies: [motionKey], revertOnUpdate: true });

  return <div ref={scope}>{children}</div>;
}
