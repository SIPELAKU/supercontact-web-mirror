"use client";

import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { useT } from "@/lib/hooks/useT";

export default function AccessDenied() {
  const text = useT().t.settingsShell;
  return (
    <div className="flex flex-col items-center justify-center text-center py-24">
      <ShieldAlert className="w-10 h-10 text-gray-300 mb-4" />
      <h2 className="text-base font-semibold text-gray-800">{text.deniedTitle}</h2>
      <p className="text-sm text-gray-500 mt-1">{text.deniedDescription}</p>
      <Link href="/settings" className="mt-4 text-sm text-[#5479EE] hover:underline">
        {text.back}
      </Link>
    </div>
  );
}
