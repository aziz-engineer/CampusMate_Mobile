import React, { createContext, useContext, useMemo, useState } from "react";
import { apiPatch } from "../lib/api";
import { translations, type AppLocale } from "../i18n/translations";

interface LocaleContextValue {
  locale: AppLocale;
  isRTL: boolean;
  t: (typeof translations)[AppLocale];
  setLocale: (next: AppLocale) => void;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<AppLocale>("fr");

  const setLocale = (next: AppLocale) => {
    setLocaleState(next);
    void apiPatch("/api/profile", { preferredLanguage: next }).catch(() => {});
  };

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      isRTL: locale === "ar",
      t: translations[locale],
      setLocale,
    }),
    [locale]
  );

  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    throw new Error("useLocale must be used inside LocaleProvider");
  }
  return ctx;
}
