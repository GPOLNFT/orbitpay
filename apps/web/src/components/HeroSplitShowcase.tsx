"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Sparkles } from "lucide-react";

const PRESET_AMOUNTS = [25, 100, 500];

const RECIPIENTS = [
  { name: "Agency Studio", pct: 70, dot: "bg-indigo-400" },
  { name: "Lead Designer", pct: 20, dot: "bg-emerald-400" },
  { name: "Tax Vault", pct: 10, dot: "bg-sky-400" },
];

export function HeroSplitShowcase() {
  const [amount, setAmount] = useState(100);
  const [pulsing, setPulsing] = useState(false);

  function triggerPulse() {
    setPulsing(true);
    setTimeout(() => setPulsing(false), 1600);
  }

  return (
    <div className="glass-obsidian rounded-[28px] p-7 text-white relative overflow-hidden">
      <div className="pointer-events-none absolute -top-24 -right-24 h-56 w-56 rounded-full bg-indigo-500/20 blur-3xl" />

      {/* Top Payment Card */}
      <div className="relative rounded-2xl bg-white/[0.06] border border-white/14 p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-sm font-medium text-slate-100 font-mono">
              orbitpay/pay/100001
            </span>
          </div>
          <span className="text-[13px] font-semibold px-3 py-1 rounded-full bg-emerald-400/15 text-emerald-300 border border-emerald-400/30">
            Zero Memo
          </span>
        </div>

        <div className="mt-5 flex items-end justify-between gap-3">
          <div>
            <div className="text-sm font-medium text-slate-200">
              Incoming Payment
            </div>
            <div className="font-mono text-4xl font-bold tracking-tight text-white tabular-nums mt-1">
              {amount}{" "}
              <span className="text-xl font-semibold text-slate-300">XLM</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {PRESET_AMOUNTS.map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => {
                  setAmount(val);
                  triggerPulse();
                }}
                className={`px-3.5 py-1.5 rounded-lg font-mono text-sm font-bold transition-all cursor-pointer ${
                  amount === val
                    ? "bg-white text-slate-950"
                    : "bg-white/[0.09] text-slate-100 hover:bg-white/[0.18]"
                }`}
              >
                {val}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Animated SVG Split Connector */}
      <div className="relative h-16 flex items-center justify-center my-1">
        <svg
          viewBox="0 0 360 64"
          fill="none"
          className="w-full h-full max-w-[360px]"
          aria-hidden="true"
        >
          <path
            d="M180 0 C180 32, 60 24, 60 64"
            stroke="rgba(129, 140, 248, 0.35)"
            strokeWidth="2.2"
          />
          <path
            d="M180 0 C180 32, 60 24, 60 64"
            stroke="#818CF8"
            strokeWidth="2.2"
            className="animate-flow-dash"
          />
          <path
            d="M180 0 L180 64"
            stroke="rgba(52, 211, 153, 0.35)"
            strokeWidth="2.2"
          />
          <path
            d="M180 0 L180 64"
            stroke="#34D399"
            strokeWidth="2.2"
            className="animate-flow-dash"
          />
          <path
            d="M180 0 C180 32, 300 24, 300 64"
            stroke="rgba(56, 189, 248, 0.35)"
            strokeWidth="2.2"
          />
          <path
            d="M180 0 C180 32, 300 24, 300 64"
            stroke="#38BDF8"
            strokeWidth="2.2"
            className="animate-flow-dash"
          />
        </svg>
        <div
          className={`absolute px-4 py-1 rounded-full text-[13px] font-semibold border transition-all ${
            pulsing
              ? "bg-emerald-400 text-slate-950 border-emerald-300 scale-105"
              : "bg-[#0D1322] text-emerald-300 border-emerald-400/35"
          }`}
        >
          {pulsing ? "Split Sent" : "Instant Split"}
        </div>
      </div>

      {/* 3 Recipient Tiles */}
      <div className="grid grid-cols-3 gap-3">
        {RECIPIENTS.map((r) => {
          const share = ((amount * r.pct) / 100).toLocaleString("en-US", {
            maximumFractionDigits: 2,
          });
          return (
            <div
              key={r.name}
              className={`rounded-2xl bg-white/[0.06] border p-4 transition-all text-left ${
                pulsing
                  ? "border-emerald-400/60 bg-emerald-400/[0.12]"
                  : "border-white/14"
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className={`h-2.5 w-2.5 rounded-full ${r.dot}`} />
                <span className="font-mono text-[13px] font-semibold text-slate-200">
                  {r.pct}%
                </span>
              </div>
              <div className="mt-3 font-mono text-xl font-bold text-white tabular-nums">
                +{share}
              </div>
              <div className="text-[13px] text-slate-200 truncate mt-1 font-medium">
                {r.name}
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Bar */}
      <div className="mt-6 pt-4 border-t border-white/12 flex items-center justify-between gap-3 text-sm">
        <div className="flex items-center gap-2 text-slate-100 font-medium">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>Single transaction with zero memos</span>
        </div>
        <Link
          href="/pay/100001"
          className="inline-flex items-center gap-1.5 font-semibold text-emerald-300 hover:text-white transition-colors shrink-0"
        >
          <Sparkles className="h-4 w-4" />
          Try Live
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
