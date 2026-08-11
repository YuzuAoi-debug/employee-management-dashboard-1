/**
 * Civic Ledger visual reminder: density is an operational preference, not a
 * separate visual theme. Keep the two modes readable, reversible, and shared.
 */

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type DisplayDensity = "comfortable" | "compact";

type DensityContextValue = {
  density: DisplayDensity;
  setDensity: (density: DisplayDensity) => void;
};

const DensityContext = createContext<DensityContextValue | null>(null);

function getStoredDensity(): DisplayDensity {
  if (typeof window === "undefined") return "comfortable";
  const stored = window.localStorage.getItem("employee-ops-density");
  return stored === "compact" ? "compact" : "comfortable";
}

export function DensityProvider({ children }: { children: ReactNode }) {
  const [density, setDensity] = useState<DisplayDensity>(getStoredDensity);

  useEffect(() => {
    window.localStorage.setItem("employee-ops-density", density);
  }, [density]);

  const value = useMemo(() => ({ density, setDensity }), [density]);

  return <DensityContext.Provider value={value}>{children}</DensityContext.Provider>;
}

export function useDensity() {
  const context = useContext(DensityContext);
  if (!context) throw new Error("useDensity must be used inside DensityProvider");
  return context;
}
