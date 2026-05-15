"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { EthioDatePickerDefaults } from "./types";

const EthioDatePickerConfigContext =
  createContext<EthioDatePickerDefaults | undefined>(undefined);

export interface EthioDatePickerProviderProps {
  config?: EthioDatePickerDefaults;
  children: ReactNode;
}

/** Wrap your app (or a section) to set global defaults for all pickers. */
export function EthioDatePickerProvider({
  config,
  children,
}: EthioDatePickerProviderProps) {
  const value = useMemo(() => config, [config]);
  return (
    <EthioDatePickerConfigContext.Provider value={value}>
      {children}
    </EthioDatePickerConfigContext.Provider>
  );
}

export function useEthioDatePickerConfig():
  | EthioDatePickerDefaults
  | undefined {
  return useContext(EthioDatePickerConfigContext);
}
