"use client";

import * as React from "react";
import type { CreditsSummary } from "@/lib/credits";

export interface CreditsContextValue {
  summary: CreditsSummary | null;
  loading: boolean;
  error: string | null;
  retry: () => void;
}

const CreditsContext = React.createContext<CreditsContextValue | null>(null);

export interface CreditsProviderProps {
  initialSummary: CreditsSummary | null;
  initialError: string | null;
  children: React.ReactNode;
}

export function CreditsProvider({
  initialSummary,
  initialError,
  children,
}: CreditsProviderProps) {
  const [summary, setSummary] = React.useState<CreditsSummary | null>(
    initialSummary
  );
  const [error, setError] = React.useState<string | null>(initialError);
  const [loading, setLoading] = React.useState<boolean>(false);

  const retry = React.useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/credits", {
        method: "GET",
        cache: "no-store",
      });

      const payload = (await response.json().catch(() => null)) as
        | CreditsSummary
        | { error?: string }
        | null;

      if (!response.ok) {
        const message =
          payload && "error" in payload && typeof payload.error === "string"
            ? payload.error
            : "We could not load your credits right now. Please try again.";
        setSummary(null);
        setError(message);
        return;
      }

      if (!payload || !("balance" in payload)) {
        setSummary(null);
        setError("We could not load your credits right now. Please try again.");
        return;
      }

      setSummary(payload);
      setError(null);
    } catch {
      setSummary(null);
      setError("We could not load your credits right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  const value = React.useMemo<CreditsContextValue>(
    () => ({ summary, loading, error, retry }),
    [summary, loading, error, retry]
  );

  return (
    <CreditsContext.Provider value={value}>{children}</CreditsContext.Provider>
  );
}

export function useCredits(): CreditsContextValue {
  const context = React.useContext(CreditsContext);
  if (!context) {
    throw new Error("useCredits must be used inside CreditsProvider.");
  }
  return context;
}
