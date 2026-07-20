"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRef } from "react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export function DashboardMotion({ children, motionKey }: { children: React.ReactNode; motionKey: string }) {
  const scope = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    gsap.fromTo("[data-motion-heading]", { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: "power3.out" });
    gsap.fromTo(".metric-card", { autoAlpha: 0, y: 20, scale: 0.96 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.72, stagger: 0.07, ease: "power3.out", delay: 0.08 });

    gsap.utils.toArray<HTMLElement>("[data-scroll-card]").forEach((card) => {
      gsap.fromTo(card, { autoAlpha: 0.45, y: 30, scale: 0.975 }, {
        autoAlpha: 1,
        y: 0,
        scale: 1,
        ease: "none",
        scrollTrigger: {
          trigger: card,
          scroller: "#main-content",
          start: "top 94%",
          end: "top 63%",
          scrub: 0.55,
        },
      });
    });
  }, { scope, dependencies: [motionKey], revertOnUpdate: true });

  return <div ref={scope}>{children}</div>;
}
