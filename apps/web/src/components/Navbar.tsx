"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  ChevronDown,
  LogOut,
  RefreshCw,
  Sparkles,
  Wallet,
} from "lucide-react";
import { useWallet } from "./WalletProvider";
import { truncateAddress } from "@/lib/stellar/config";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/create", label: "Create Link" },
  { href: "/explore", label: "Activity" },
  { href: "/how-it-works", label: "How It Works" },
];

export function Navbar() {
  const pathname = usePathname();
  const isDarkHeroRoute = pathname === "/";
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
    <header
      className={`sticky top-0 z-40 transition-colors backdrop-blur-xl border-b ${
        isDarkHeroRoute
          ? "bg-[#070A12]/88 border-white/10 text-white"
          : "bg-white/88 border-stone-200/80 text-stone-950"
      }`}
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-8 h-20 flex items-center justify-between gap-4">
        {/* Prominent Executive Brand Wordmark & Bespoke Emblem */}
        <Link href="/" className="flex items-center gap-3.5 group shrink-0">
          <div className="relative h-11 w-11 rounded-2xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-slate-950 flex items-center justify-center shadow-[0_8px_24px_-6px_rgba(79,70,229,0.55)] ring-1 ring-white/20 group-hover:scale-[1.04] transition-transform">
            <svg
              width="26"
              height="26"
              viewBox="0 0 28 28"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <circle
                cx="14"
                cy="14"
                r="9.5"
                stroke="white"
                strokeOpacity="0.9"
                strokeWidth="2.1"
                strokeDasharray="42 16"
                strokeLinecap="round"
              />
              <circle
                cx="14"
                cy="14"
                r="4.2"
                fill="url(#orbitCore)"
              />
              <circle cx="21.5" cy="7.5" r="2.3" fill="#A5B4FC" />
              <defs>
                <linearGradient
                  id="orbitCore"
                  x1="10"
                  y1="10"
                  x2="18"
                  y2="18"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop stopColor="#6EE7B7" />
                  <stop offset="1" stopColor="#10B981" />
                </linearGradient>
              </defs>
            </svg>
          </div>
          <div className="flex flex-col leading-none">
            <span className="text-[22px] sm:text-[24px] font-extrabold tracking-[-0.04em]">
              Orbit
              <span
                className={
                  isDarkHeroRoute ? "text-emerald-400" : "text-indigo-600"
                }
              >
                Pay
              </span>
            </span>
          </div>
        </Link>

        {/* Centered Refined Navigation Pill */}
        <nav
          className={`hidden md:flex items-center gap-1 p-1 rounded-full border ${
            isDarkHeroRoute
              ? "bg-white/[0.05] border-white/10"
              : "bg-stone-100/90 border-stone-200/80"
          }`}
        >
          {NAV_LINKS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href) ||
                  (item.href === "/how-it-works" &&
                    pathname.startsWith("/inspector"));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-4 py-1.5 rounded-full text-[13px] font-semibold transition-all ${
                  active
                    ? isDarkHeroRoute
                      ? "bg-white text-slate-950 shadow-sm"
                      : "bg-slate-950 text-white shadow-sm"
                    : isDarkHeroRoute
                    ? "text-slate-300 hover:text-white hover:bg-white/[0.06]"
                    : "text-stone-600 hover:text-stone-950 hover:bg-white/70"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right: Minimal Status + Wallet Control */}
        <div className="relative flex items-center gap-3">
          {wallet ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className={`flex items-center gap-2.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
                  isDarkHeroRoute
                    ? "border-white/15 bg-white/[0.07] hover:bg-white/[0.12] text-white"
                    : "border-stone-200 bg-white hover:bg-stone-50 text-stone-900 shadow-xs"
                }`}
              >
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                <span className="font-mono">
                  {truncateAddress(wallet.publicKey, 4, 4)}
                </span>
                {balanceXlm !== null && (
                  <span
                    className={`hidden sm:inline font-mono tabular-nums border-l pl-2.5 ${
                      isDarkHeroRoute
                        ? "border-white/15 text-slate-300"
                        : "border-stone-200 text-stone-500"
                    }`}
                  >
                    {balanceXlm} XLM
                  </span>
                )}
                <ChevronDown className="h-3.5 w-3.5 opacity-60" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2.5 w-68 rounded-2xl border border-stone-200 bg-white text-stone-900 shadow-2xl p-3 z-50">
                  <div className="px-2.5 py-2 border-b border-stone-100 mb-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-stone-400 uppercase tracking-wider">
                        {wallet.label}
                      </span>
                      <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                        Testnet
                      </span>
                    </div>
                    <div className="font-mono text-xs text-stone-800 break-all mt-1.5">
                      {wallet.publicKey}
                    </div>
                    {balanceXlm !== null && (
                      <div className="mt-2 text-xs font-mono font-bold text-emerald-700">
                        {balanceXlm} XLM
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      refreshBalance();
                      setMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-medium text-stone-700 hover:bg-stone-100 cursor-pointer"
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
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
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
                className={`inline-flex items-center gap-2 rounded-full px-4.5 py-2.5 text-xs sm:text-[13px] font-semibold shadow-sm transition-all cursor-pointer disabled:opacity-60 ${
                  isDarkHeroRoute
                    ? "bg-white hover:bg-emerald-300 text-slate-950"
                    : "bg-slate-950 hover:bg-indigo-600 text-white"
                }`}
              >
                <Wallet className="h-4 w-4" />
                {connecting ? "Connecting…" : "Connect"}
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2.5 w-76 rounded-2xl border border-stone-200 bg-white text-stone-900 shadow-2xl p-3.5 z-50 space-y-2.5">
                  <div className="text-xs font-bold text-stone-900 px-1">
                    Start on Stellar Testnet
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      setMenuOpen(false);
                      await connectQuickTestnet().catch(() => {});
                    }}
                    className="w-full text-left p-3 rounded-xl border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-50 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2 text-xs font-bold text-indigo-950">
                      <Sparkles className="h-4 w-4 text-indigo-600" />
                      1-Click Demo Wallet (Free)
                    </div>
                    <p className="text-[11px] text-indigo-900/75 mt-1 leading-snug">
                      Instant browser wallet funded with 10,000 test XLM. No extension required.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      setMenuOpen(false);
                      await connectFreighter();
                    }}
                    className="w-full text-left p-3 rounded-xl border border-stone-200 hover:bg-stone-50 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2 text-xs font-bold text-stone-900">
                      <Wallet className="h-4 w-4 text-stone-600" />
                      Freighter / Varial Wallet
                    </div>
                    <p className="text-[11px] text-stone-500 mt-1 leading-snug">
                      Connect your existing Stellar browser extension.
                    </p>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Nav */}
      <div
        className={`md:hidden border-t px-4 py-2 flex items-center gap-1 overflow-x-auto ${
          isDarkHeroRoute ? "border-white/10" : "border-stone-100"
        }`}
      >
        {NAV_LINKS.map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${
                active
                  ? isDarkHeroRoute
                    ? "bg-white text-slate-950"
                    : "bg-slate-950 text-white"
                  : isDarkHeroRoute
                  ? "text-slate-300"
                  : "text-stone-600"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </div>

      {error && (
        <div className="bg-rose-600 text-white text-xs px-5 py-2.5 flex items-center justify-between max-w-6xl mx-auto">
          <span>{error}</span>
          <button
            type="button"
            onClick={clearError}
            className="underline font-semibold ml-4 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}
    </header>
  );
}
