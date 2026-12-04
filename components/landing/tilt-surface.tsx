"use client";

import * as React from "react";
import { cn } from "@/lib/cn";

export interface TiltSurfaceProps extends React.ComponentProps<"div"> {
  maxTiltDeg?: number;
}

export function TiltSurface({
  children,
  className,
  maxTiltDeg = 4,
  style,
  ref,
  onPointerMove,
  onPointerLeave,
  ...props
}: TiltSurfaceProps) {
  const internalRef = React.useRef<HTMLDivElement>(null);
  const frameRef = React.useRef<number | null>(null);
  const canTiltRef = React.useRef(false);

  const setMergedRef = React.useCallback(
    (node: HTMLDivElement | null) => {
      internalRef.current = node;
      if (typeof ref === "function") {
        ref(node);
      } else if (ref) {
        ref.current = node;
      }
    },
    [ref]
  );

  React.useEffect(() => {
    const hoverFine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    const updateCapability = () => {
      canTiltRef.current = hoverFine.matches && !reduced.matches;
      if (!canTiltRef.current && internalRef.current) {
        internalRef.current.style.transform = "";
      }
    };

    updateCapability();
    hoverFine.addEventListener("change", updateCapability);
    reduced.addEventListener("change", updateCapability);

    return () => {
      hoverFine.removeEventListener("change", updateCapability);
      reduced.removeEventListener("change", updateCapability);
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
      }
    };
  }, []);

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    onPointerMove?.(event);

    if (!canTiltRef.current || event.pointerType !== "mouse") return;
    const node = internalRef.current;
    if (!node) return;

    const rect = node.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const nx = (event.clientX - rect.left) / rect.width - 0.5;
    const ny = (event.clientY - rect.top) / rect.height - 0.5;
    const rotateY = Number((nx * maxTiltDeg * 2).toFixed(2));
    const rotateX = Number((-ny * maxTiltDeg * 2).toFixed(2));

    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current);
    }

    frameRef.current = requestAnimationFrame(() => {
      node.style.transition = "transform 80ms ease-out";
      node.style.transform = `perspective(900px) translateY(-2px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
    });
  };

  const handlePointerLeave = (event: React.PointerEvent<HTMLDivElement>) => {
    onPointerLeave?.(event);

    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }

    const node = internalRef.current;
    if (!node) return;

    node.style.transition = "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)";
    node.style.transform = "";
  };

  return (
    <div
      ref={setMergedRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={cn("portal-card-lift will-change-transform", className)}
      style={style}
      {...props}
    >
      {children}
    </div>
  );
}
