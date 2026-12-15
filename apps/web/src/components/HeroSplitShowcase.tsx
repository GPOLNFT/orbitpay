"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Sparkles } from "lucide-react";

const PRESET_AMOUNTS = [25, 100, 500];

const RECIPIENTS = [
  { name: "Agency Studio", pct: 70, color: "from-indigo-500 to-indigo-400", dot: "bg-indigo-400" },
  { name: "Lead Designer", pct: 20, color: "from-emerald-400 to-teal-400", dot: "bg-emerald-400" },
  { name: "Tax Vault", pct: 10, color: "from-sky-400 to-cyan-300", dot: "bg-sky-400" },
];

export function HeroSplitShowcase() {
  const [amount, setAmount] = useState(100);
  const [pulsing, setPulsing] = useState(false);

  function triggerPulse() {
    setPulsing(true);
    setTimeout(() => setPulsing(false), 1600);
  }

  return (
    <div className="glass-obsidian rounded-[28px] p-6 sm:p-7 text-white relative overflow-hidden">
      {/* Subtle top-right specular sheen */}
      <div className="pointer-events-none absolute -top-24 -right-24 h-56 w-56 rounded-full bg-indigo-500/20 blur-3xl" />

      {/* Top Payment Link Card */}
      <div className="relative rounded-2xl bg-white/[0.045] border border-white/10 p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs font-semibold text-slate-300">
              orbitpay/pay/100001
            </span>
          </div>
          <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-400/15 text-emerald-300 border border-emerald-400/25">
            No Memo Required
          </span>
        </div>

        <div className="mt-4 flex items-end justify-between gap-3">
          <div>
            <div className="text-xs text-slate-400">Incoming Payment</div>
            <div className="font-mono text-3xl sm:text-4xl font-bold tracking-tight text-white tabular-nums mt-0.5">
              {amount}{" "}
              <span className="text-lg font-semibold text-slate-400">XLM</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {PRESET_AMOUNTS.map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => {
                  setAmount(val);
                  triggerPulse();
                }}
                className={`px-2.5 py-1 rounded-lg font-mono text-xs font-semibold transition-all cursor-pointer ${
                  amount === val
                    ? "bg-white text-slate-950"
                    : "bg-white/[0.06] text-slate-300 hover:bg-white/[0.12]"
                }`}
              >
                {val}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Animated SVG Split Connector */}
      <div className="relative h-14 flex items-center justify-center my-0.5">
        <svg
          viewBox="0 0 360 56"
          fill="none"
          className="w-full h-full max-w-[340px]"
          aria-hidden="true"
        >
          <path
            d="M180 0 C180 28, 60 22, 60 56"
            stroke="rgba(129, 140, 248, 0.35)"
            strokeWidth="2"
          />
          <path
            d="M180 0 C180 28, 60 22, 60 56"
            stroke="#818CF8"
            strokeWidth="2"
            className="animate-flow-dash"
          />
          <path
            d="M180 0 L180 56"
            stroke="rgba(52, 211, 153, 0.35)"
            strokeWidth="2"
          />
          <path
            d="M180 0 L180 56"
            stroke="#34D399"
            strokeWidth="2"
            className="animate-flow-dash"
          />
          <path
            d="M180 0 C180 28, 300 22, 300 56"
            stroke="rgba(56, 189, 248, 0.35)"
            strokeWidth="2"
          />
          <path
            d="M180 0 C180 28, 300 22, 300 56"
            stroke="#38BDF8"
            strokeWidth="2"
            className="animate-flow-dash"
          />
        </svg>
        <div
          className={`absolute px-3 py-1 rounded-full text-[11px] font-semibold border transition-all ${
            pulsing
              ? "bg-emerald-400 text-slate-950 border-emerald-300 scale-105"
              : "bg-[#0D1322] text-emerald-300 border-emerald-400/30"
          }`}
        >
          {pulsing ? "✓ Split Sent!" : "Instant Split"}
        </div>
      </div>

      {/* 3 Recipient Tiles */}
      <div className="grid grid-cols-3 gap-2.5">
        {RECIPIENTS.map((r) => {
          const share = ((amount * r.pct) / 100).toLocaleString("en-US", {
            maximumFractionDigits: 2,
          });
          return (
            <div
              key={r.name}
              className={`rounded-2xl bg-white/[0.045] border p-3.5 transition-all ${
                pulsing
                  ? "border-emerald-400/50 bg-emerald-400/[0.08]"
                  : "border-white/10"
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className={`h-2 w-2 rounded-full ${r.dot}`} />
                <span className="font-mono text-[11px] font-semibold text-slate-400">
                  {r.pct}%
                </span>
              </div>
              <div className="mt-2.5 font-mono text-base sm:text-lg font-bold text-white tabular-nums">
                +{share}
              </div>
              <div className="text-[11px] text-slate-400 truncate mt-0.5">
                {r.name}
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Interactive Footer */}
      <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-300">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>1 transaction · 0 lost memos</span>
        </div>
        <Link
          href="/pay/100001"
          className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300 hover:text-white transition-colors"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Try live
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
