"use client";

import { motion, useSpring, useTransform, type SpringOptions } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

type SpotlightProps = {
  className?: string;
  size?: number;
  springOptions?: SpringOptions;
};

export function Spotlight({
  className,
  size = 280,
  springOptions = { bounce: 0, damping: 28, stiffness: 180 },
}: SpotlightProps) {
  const markerRef = useRef<HTMLDivElement>(null);
  const [parent, setParent] = useState<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);
  const mouseX = useSpring(0, springOptions);
  const mouseY = useSpring(0, springOptions);
  const left = useTransform(mouseX, (value) => `${value - size / 2}px`);
  const top = useTransform(mouseY, (value) => `${value - size / 2}px`);

  useEffect(() => {
    const element = markerRef.current?.parentElement;
    if (!element) return;
    setParent(element);
  }, []);

  const handleMove = useCallback((event: MouseEvent) => {
    if (!parent) return;
    const bounds = parent.getBoundingClientRect();
    mouseX.set(event.clientX - bounds.left);
    mouseY.set(event.clientY - bounds.top);
  }, [mouseX, mouseY, parent]);
  const handleEnter = useCallback(() => setVisible(true), []);
  const handleLeave = useCallback(() => setVisible(false), []);

  useEffect(() => {
    if (!parent) return;
    parent.addEventListener("mousemove", handleMove, { passive: true });
    parent.addEventListener("mouseenter", handleEnter);
    parent.addEventListener("mouseleave", handleLeave);
    return () => {
      parent.removeEventListener("mousemove", handleMove);
      parent.removeEventListener("mouseenter", handleEnter);
      parent.removeEventListener("mouseleave", handleLeave);
    };
  }, [handleEnter, handleLeave, handleMove, parent]);

  return (
    <motion.div
      ref={markerRef}
      aria-hidden="true"
      className={cn("auth-robot-spotlight", visible && "is-visible", className)}
      style={{ width: size, height: size, left, top }}
    />
  );
}
