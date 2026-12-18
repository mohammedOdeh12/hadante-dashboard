"use client";

import { useState } from "react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { NurseryBrandingProvider } from "@/components/providers/NurseryBrandingProvider";
import { Header } from "./Header";
import { Sidebar } from "./Sidebar";

export function AdminShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);

  return (
    <AuthGuard>
      <NurseryBrandingProvider>
        <div className="min-h-screen">
          <Header
            onMenuClick={() => setMobileOpen(true)}
            desktopCollapsed={desktopCollapsed}
            onToggleDesktop={() => setDesktopCollapsed((prev) => !prev)}
          />
          <div className="flex">
            <Sidebar
              mobileOpen={mobileOpen}
              desktopCollapsed={desktopCollapsed}
              onCloseMobile={() => setMobileOpen(false)}
            />
            <main className="min-w-0 flex-1 p-4 lg:p-6">{children}</main>
          </div>
        </div>
      </NurseryBrandingProvider>
    </AuthGuard>
  );
}
