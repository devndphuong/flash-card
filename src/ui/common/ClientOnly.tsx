"use client";
import React from "react";
import LoadingPage from "../loading/LoadingPage";
import { useHydrated } from "./hooks";

/**
 * Pages read their saved settings from localStorage, which only exists in the
 * browser. Rendering them after hydration keeps server and client HTML equal
 * and lets children read storage directly in their state initialisers.
 */
const ClientOnly: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const hydrated = useHydrated();
  return hydrated ? <>{children}</> : <LoadingPage />;
};

export default ClientOnly;
