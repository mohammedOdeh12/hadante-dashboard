"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { authService } from "@/services/auth.service";
import { getNurseryLogoUrl } from "@/lib/media";
import { applyNurseryTheme, resetNurseryTheme } from "@/lib/theme";
import type { NurserySummary, User } from "@/types/login";

interface NurseryBrandingContextValue {
  user: User | null;
  nursery: NurserySummary | null;
  logoUrl: string | null;
}

const NurseryBrandingContext = createContext<NurseryBrandingContextValue>({
  user: null,
  nursery: null,
  logoUrl: null,
});

export function NurseryBrandingProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    authService
      .getCurrentUser()
      .then((currentUser) => {
        setUser(currentUser);
        if (currentUser.nursery?.main_color) {
          applyNurseryTheme(currentUser.nursery.main_color);
        } else {
          resetNurseryTheme();
        }
      })
      .catch(() => {
        setUser(null);
        resetNurseryTheme();
      });

    return () => {
      resetNurseryTheme();
    };
  }, []);

  const nursery = user?.nursery ?? null;
  const logoUrl = getNurseryLogoUrl(nursery?.logo);

  return (
    <NurseryBrandingContext.Provider value={{ user, nursery, logoUrl }}>
      {children}
    </NurseryBrandingContext.Provider>
  );
}

export function useNurseryBranding() {
  return useContext(NurseryBrandingContext);
}