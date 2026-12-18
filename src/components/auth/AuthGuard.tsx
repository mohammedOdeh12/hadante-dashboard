"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/i18n/LanguageProvider";
import { authService } from "@/services/auth.service";

const subscribe = () => () => {};

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { t } = useLanguage();
  const loggedIn = useSyncExternalStore(subscribe, () => authService.isLoggedIn(), () => null);

  useEffect(() => {
    if (loggedIn === false) router.replace("/login");
  }, [loggedIn, router]);

  if (!loggedIn) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted">
        {t.common.loading}
      </div>
    );
  }
  return <>{children}</>;
}