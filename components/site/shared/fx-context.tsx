"use client";

import { createContext, useContext } from "react";
import type { FxRateInfo } from "@/lib/fx/convert";

const FxContext = createContext<FxRateInfo | null>(null);

/** The last good NPR-per-USD rate, read once in the root layout (WP-07). */
export function FxProvider({ value, children }: { value: FxRateInfo | null; children: React.ReactNode }) {
  return <FxContext.Provider value={value}>{children}</FxContext.Provider>;
}

export const useFx = () => useContext(FxContext);
