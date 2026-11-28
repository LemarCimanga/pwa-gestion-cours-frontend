"use client";

import { useState } from "react";

import { MobileNav } from "@/components/layout/MobileNav";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import { OfflineBanner } from "@/components/student/OfflineBanner";

interface StudentShellProps {
  user: {
    name: string;
    email: string;
    role: "STUDENT" | "PROF" | "STAFF";
  };
  children: React.ReactNode;
}

export function StudentShell({ user, children }: StudentShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar
        role="STUDENT"
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex flex-1 flex-col min-w-0">
        <Topbar user={user} onMenuClick={() => setSidebarOpen(true)} />
        <OfflineBanner />

        <main className="flex-1 px-4 py-6 pb-24 lg:px-6 lg:pb-6">
          <div className="mx-auto w-full max-w-7xl">{children}</div>
        </main>
      </div>

      <MobileNav role="STUDENT" />
    </div>
  );
}