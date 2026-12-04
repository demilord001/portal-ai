"use client";

import * as React from "react";
import { cn } from "@/lib/cn";

export interface RevealProps extends React.HTMLAttributes<HTMLDivElement> {
  delayMs?: number;
}

export function Reveal({
  children,
  className,
  delayMs = 0,
  style,
  ...props
}: RevealProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [visible, setVisible] = React.useState(false);

  React.useEffect(() => {
    const node = ref.current;
    if (!node) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (reducedMotion || typeof IntersectionObserver === "undefined") {
      const raf = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(raf);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.top < 0) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      {
        threshold: 0.08,
        rootMargin: "0px 0px -24px 0px",
      }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      data-reveal={visible ? "visible" : "hidden"}
      className={cn("portal-reveal", className)}
      style={
        delayMs > 0
          ? ({ ...style, "--reveal-delay": `${delayMs}ms` } as React.CSSProperties)
          : style
      }
      {...props}
    >
      {children}
    </div>
  );
}
