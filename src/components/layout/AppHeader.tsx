"use client";

import Link from "next/link";
import { PrivyConnectButton } from "@/components/ui/PrivyConnectButton";

export function AppHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-[color:var(--surface-border)] bg-[color:var(--surface-glass)] backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-3">
        <div className="flex items-center gap-6">
          <Link className="text-sm font-semibold text-transparent bg-[image:var(--brand-gradient)] bg-clip-text" href="/feed">
            LoomClip
          </Link>
          <nav className="hidden items-center gap-4 text-sm text-zinc-600 dark:text-white/70 sm:flex">
            <Link className="hover:text-zinc-900 dark:hover:text-white" href="/feed">
              Feed
            </Link>
            <Link className="hover:text-zinc-900 dark:hover:text-white" href="/studio">
              Studio
            </Link>
          </nav>
        </div>
        <PrivyConnectButton showDisconnect />
      </div>
    </header>
  );
}
