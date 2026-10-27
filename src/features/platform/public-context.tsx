"use client";
import { createContext, type ReactNode } from "react";
import type { PlatformState } from "./store";
export const PublicPlatformContext = createContext<PlatformState | null>(null);
export function PublicPlatformProvider({
  state,
  children,
}: {
  state: PlatformState;
  children: ReactNode;
}) {
  return (
    <PublicPlatformContext.Provider value={state}>
      {children}
    </PublicPlatformContext.Provider>
  );
}
