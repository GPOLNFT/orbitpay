"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  ChevronDown,
  LogOut,
  Moon,
  RefreshCw,
  Sparkles,
  Sun,
  Wallet,
} from "lucide-react";
import { useTheme } from "./ThemeProvider";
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
  const { theme, toggleTheme } = useTheme();
  const isDarkHeader =
    theme === "dark" ||
    pathname === "/" ||
    pathname === "/how-it-works" ||
    pathname.startsWith("/pay/");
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
      className={`sticky top-0 z-40 backdrop-blur-xl border-b ${
        isDarkHeader
          ? "bg-[#080C16]/92 border-white/12 text-white"
          : "bg-[#FAF9F5]/92 border-stone-300/70 text-slate-950"
      }`}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-8 h-20 sm:h-24 flex items-center justify-between gap-2 sm:gap-6">
        {/* Large, Commanding Brand Logo & Wordmark */}
        <Link href="/" className="flex items-center gap-2.5 sm:gap-4 group shrink-0">
          <div className="relative h-10 w-10 sm:h-13 sm:w-13 rounded-xl sm:rounded-2xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-slate-950 flex items-center justify-center shadow-[0_10px_28px_-6px_rgba(79,70,229,0.6)] ring-1 ring-white/25 group-hover:scale-[1.03] transition-transform">
            <svg
              width="30"
              height="30"
              viewBox="0 0 28 28"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <circle
                cx="14"
                cy="14"
                r="9.5"
                stroke="white"
                strokeOpacity="0.95"
                strokeWidth="2.2"
                strokeDasharray="42 16"
                strokeLinecap="round"
              />
              <circle cx="14" cy="14" r="4.3" fill="url(#orbitCoreLg)" />
              <circle cx="21.5" cy="7.5" r="2.5" fill="#A5B4FC" />
              <defs>
                <linearGradient
                  id="orbitCoreLg"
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
          <span
            className={`text-[22px] sm:text-[30px] font-extrabold tracking-[-0.035em] leading-none ${
              isDarkHeader ? "text-white" : "text-slate-950"
            }`}
          >
            Orbit
            <span className={isDarkHeader ? "text-emerald-400" : "text-indigo-600"}>
              Pay
            </span>
          </span>
        </Link>

        {/* Larger, Spacious Navigation Bar */}
        <nav
          className={`hidden lg:flex items-center gap-1.5 p-1.5 rounded-full border ${
            isDarkHeader
              ? "bg-white/[0.06] border-white/12"
              : "bg-[#ECEAE3] border-stone-300/70"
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
                className={`px-5 py-2.5 rounded-full text-[15px] font-semibold transition-all ${
                  active
                    ? isDarkHeader
                      ? "bg-[#FAF9F5] text-slate-950 shadow-sm"
                      : "bg-slate-950 text-[#FAF9F5] shadow-sm"
                    : isDarkHeader
                    ? "text-slate-200 hover:text-white hover:bg-white/[0.08]"
                    : "text-slate-700 hover:text-slate-950 hover:bg-[#FAF9F5]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right: Theme Toggle + Larger Legible Wallet Pill */}
        <div className="relative flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
            }
            title={
              theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
            }
            className={`h-10 w-10 sm:h-11 sm:w-11 rounded-full flex items-center justify-center border transition-all cursor-pointer shrink-0 ${
              isDarkHeader
                ? "bg-white/[0.08] border-white/15 text-slate-100 hover:bg-white/[0.15]"
                : "bg-[#ECEAE3] border-stone-300/80 text-slate-800 hover:bg-stone-200/80"
            }`}
          >
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          {wallet ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className={`flex items-center gap-2 sm:gap-3 rounded-full border px-3 py-2 sm:px-4.5 sm:py-2.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  isDarkHeader
                    ? "border-white/18 bg-white/[0.08] hover:bg-white/[0.14] text-white"
                    : "border-slate-300 bg-white hover:bg-slate-50 text-slate-900 shadow-xs"
                }`}
              >
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                <span className="font-mono">
                  {truncateAddress(wallet.publicKey, 4, 4)}
                </span>
                {balanceXlm !== null && (
                  <span
                    className={`hidden sm:inline font-mono tabular-nums border-l pl-3 ${
                      isDarkHeader
                        ? "border-white/20 text-slate-200"
                        : "border-slate-200 text-slate-600"
                    }`}
                  >
                    {balanceXlm} XLM
                  </span>
                )}
                <ChevronDown className="h-4 w-4 opacity-70" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-3 w-76 rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl p-4 z-50">
                  <div className="pb-3 border-b border-slate-100 mb-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                        {wallet.label}
                      </span>
                      <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                        Testnet
                      </span>
                    </div>
                    <div className="font-mono text-xs text-slate-800 break-all mt-2">
                      {wallet.publicKey}
                    </div>
                    {balanceXlm !== null && (
                      <div className="mt-2 text-sm font-mono font-bold text-emerald-700">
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
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    <RefreshCw className="h-4 w-4" />
                    Refresh Balance
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      disconnect();
                      setMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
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
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 sm:px-6 sm:py-3 text-sm sm:text-[15px] font-bold shadow-sm cursor-pointer disabled:opacity-60 ${
                  isDarkHeader
                    ? "bg-white hover:bg-emerald-300 text-slate-950"
                    : "bg-slate-950 hover:bg-indigo-600 text-white"
                }`}
              >
                <Wallet className="h-4 w-4" />
                {connecting ? "Connecting…" : "Connect"}
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-3 w-80 rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl p-4 z-50 space-y-3">
                  <div className="text-sm font-bold text-slate-900">
                    Connect on Stellar Testnet
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      setMenuOpen(false);
                      await connectQuickTestnet().catch(() => {});
                    }}
                    className="w-full text-left p-3.5 rounded-xl border border-indigo-200 bg-indigo-50/80 hover:bg-indigo-50 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2 text-sm font-bold text-indigo-950">
                      <Sparkles className="h-4 w-4 text-indigo-600" />
                      Free Demo Wallet
                    </div>
                    <p className="text-[13px] text-indigo-950/80 mt-1 leading-snug">
                      Creates a funded 10,000 XLM Testnet wallet instantly with no extension needed
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      setMenuOpen(false);
                      await connectFreighter();
                    }}
                    className="w-full text-left p-3.5 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                      <Wallet className="h-4 w-4 text-slate-600" />
                      Freighter / Varial Wallet
                    </div>
                    <p className="text-[13px] text-slate-600 mt-1 leading-snug">
                      Sign with your browser extension.
                    </p>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Tablet / Mobile Nav */}
      <div
        className={`lg:hidden border-t px-6 py-2.5 flex items-center gap-2 overflow-x-auto ${
          isDarkHeader ? "border-white/10" : "border-slate-200"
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
              className={`px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap ${
                active
                  ? isDarkHeader
                    ? "bg-white text-slate-950"
                    : "bg-slate-950 text-white"
                  : isDarkHeader
                  ? "text-slate-200"
                  : "text-slate-700"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </div>

      {error && (
        <div className="bg-rose-600 text-white text-sm px-6 py-3 flex items-center justify-between max-w-6xl mx-auto">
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
