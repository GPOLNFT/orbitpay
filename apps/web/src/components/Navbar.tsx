"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  ChevronDown,
  LogOut,
  Plus,
  RefreshCw,
  SearchCode,
  Sparkles,
  Wallet,
  Activity,
} from "lucide-react";
import { useWallet } from "./WalletProvider";
import { truncateAddress } from "@/lib/stellar/config";

const NAV_LINKS = [
  { href: "/", label: "Overview" },
  { href: "/create", label: "Create Link", icon: Plus },
  { href: "/inspector", label: "W-Inspector", icon: SearchCode },
  { href: "/explore", label: "Live Proof", icon: Activity },
];

export function Navbar() {
  const pathname = usePathname();
  const {
    wallet,
    balanceXlm,
    connecting,
    error,
    connectFreighter,
    connectQuickTestnet,
    disconnect,
    refreshBalance,
    clearError,
  } = useWallet();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-7">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-indigo-600 to-slate-900 flex items-center justify-center shadow-sm group-hover:scale-[1.03] transition-transform">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                className="text-white"
              >
                <circle
                  cx="12"
                  cy="12"
                  r="8"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeDasharray="36 14"
                />
                <circle cx="12" cy="12" r="3" fill="#34D399" />
                <circle cx="19" cy="7" r="2" fill="#A5B4FC" />
              </svg>
            </div>
            <div className="leading-tight">
              <span className="font-bold text-[15px] tracking-tight text-slate-900">
                OrbitPay
              </span>
              <span className="hidden sm:inline-block ml-2 text-[10px] font-mono font-medium uppercase tracking-wider px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-100">
                P30 · CAP-84
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {NAV_LINKS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    active
                      ? "bg-slate-900 text-white"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="relative flex items-center gap-2.5">
          <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2.5 py-1 rounded-full">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Testnet
          </span>

          {wallet ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-1.5 text-sm shadow-xs transition-colors cursor-pointer"
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    wallet.kind === "quick-testnet"
                      ? "bg-indigo-500"
                      : "bg-emerald-500"
                  }`}
                />
                <span className="font-mono text-xs font-medium text-slate-800">
                  {truncateAddress(wallet.publicKey, 4, 4)}
                </span>
                {balanceXlm !== null && (
                  <span className="hidden sm:inline text-xs font-mono text-slate-500 border-l border-slate-200 pl-2 tabular-nums">
                    {balanceXlm} XLM
                  </span>
                )}
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-slate-200 bg-white shadow-xl p-3 z-50">
                  <div className="px-2 py-1.5 border-b border-slate-100 mb-2">
                    <div className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
                      {wallet.label}
                    </div>
                    <div className="font-mono text-xs text-slate-800 break-all mt-1">
                      {wallet.publicKey}
                    </div>
                    {balanceXlm !== null && (
                      <div className="mt-1.5 text-xs font-mono font-semibold text-emerald-700">
                        Balance: {balanceXlm} XLM
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      refreshBalance();
                      setMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Refresh Balance
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      disconnect();
                      setMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Disconnect
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="relative">
              <button
                type="button"
                disabled={connecting}
                onClick={() => setMenuOpen((o) => !o)}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white px-3.5 py-2 text-xs sm:text-sm font-semibold shadow-sm transition-colors cursor-pointer disabled:opacity-60"
              >
                <Wallet className="h-4 w-4" />
                {connecting ? "Connecting…" : "Connect Wallet"}
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-slate-200 bg-white shadow-xl p-3 z-50 space-y-2">
                  <div className="text-xs font-semibold text-slate-900 px-1">
                    Choose a Stellar Testnet Signer
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      setMenuOpen(false);
                      await connectQuickTestnet().catch(() => {});
                    }}
                    className="w-full text-left p-2.5 rounded-xl border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-50 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2 text-xs font-semibold text-indigo-900">
                      <Sparkles className="h-4 w-4 text-indigo-600" />
                      Instant Testnet Wallet (1-Click)
                    </div>
                    <p className="text-[11px] text-indigo-700/80 mt-0.5 leading-snug">
                      Generates a browser Testnet keypair & funds 10,000 XLM via Friendbot. Zero extension needed.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      setMenuOpen(false);
                      await connectFreighter();
                    }}
                    className="w-full text-left p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                      <Wallet className="h-4 w-4 text-slate-600" />
                      Freighter / Varial Extension
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                      Sign directly with your browser wallet on Stellar Testnet.
                    </p>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Nav */}
      <div className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center gap-1 overflow-x-auto">
        {NAV_LINKS.map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap ${
                active
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </div>

      {error && (
        <div className="bg-rose-50 border-b border-rose-200 text-rose-800 text-xs px-4 py-2 flex items-center justify-between max-w-6xl mx-auto">
          <span>{error}</span>
          <button
            type="button"
            onClick={clearError}
            className="underline font-medium ml-4 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}
    </header>
  );
}
