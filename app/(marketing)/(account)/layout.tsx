import React from "react";
import ThemeSwitch from "@/components/layout/ThemeSwitch";

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen flex justify-center bg-[#F5F5FA] font-sans">
      {/* Light/Dark: these pages have no Navbar to hold the switch. */}
      <div className="fixed right-4 top-4 z-50 md:right-6 md:top-6">
        <ThemeSwitch />
      </div>
      {children}
    </main>
  );
}
