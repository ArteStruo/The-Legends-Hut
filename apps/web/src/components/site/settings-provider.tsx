"use client";

import { createContext, useContext } from "react";
import type { SiteSettings } from "@/lib/api-types";

const SettingsContext = createContext<SiteSettings | null>(null);

/** Makes the admin-managed settings (hours, happy hours, toggles) available to client components. */
export function SettingsProvider({ value, children }: { value: SiteSettings; children: React.ReactNode }) {
  return <SettingsContext value={value}>{children}</SettingsContext>;
}

export function useSettings() {
  const s = useContext(SettingsContext);
  if (!s) throw new Error("useSettings must be used inside <SettingsProvider>");
  return s;
}
