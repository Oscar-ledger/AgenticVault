"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

const PLACEHOLDER = "placeholder-project-id";

export function ProductionWarning() {
  const [mounted, setMounted] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || dismissed) return null;
  const projectId = typeof window !== "undefined" ? process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID : null;
  const isPlaceholder = !projectId || projectId === PLACEHOLDER;
  if (!isPlaceholder) return null;

  return (
    <div className="border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-center text-sm text-amber-200">
      Using placeholder WalletConnect project ID. For production, set{" "}
      <code className="rounded bg-amber-500/20 px-1">NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID</code> in your environment.{" "}
      <Link href="/settings" className="underline hover:no-underline">Settings</Link>
      {" · "}
      <button type="button" onClick={() => setDismissed(true)} className="underline hover:no-underline">
        Dismiss
      </button>
    </div>
  );
}
