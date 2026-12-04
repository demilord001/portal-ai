"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { IconButton } from "@/components/ui/icon-button";

const emptySubscribe = () => () => {};

export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const isDark = mounted && resolvedTheme === "dark";
  const label = !mounted
    ? "Toggle color theme"
    : isDark
      ? "Switch to light mode"
      : "Switch to dark mode";

  return (
    <IconButton
      variant="ghost"
      aria-label={label}
      aria-pressed={mounted ? isDark : undefined}
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className={className}
    >
      {!mounted ? (
        <span className="size-[18px]" aria-hidden="true" />
      ) : isDark ? (
        <Sun className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
      ) : (
        <Moon className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
      )}
    </IconButton>
  );
}
