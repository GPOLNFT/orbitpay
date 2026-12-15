"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  ExternalLink,
  RefreshCw,
} from "lucide-react";
import {
  explorerAccountUrl,
  explorerTxUrl,
  stroopsToDisplay,
  truncateAddress,
} from "@/lib/stellar/config";
import {
  fetchProtocolStats,
  fetchRecentLinks,
  fetchRecentReceipts,
} from "@/lib/stellar/contract";
import type {
  PaymentLink,
  ProtocolStats,
  Receipt,
} from "@/lib/stellar/types";

export default function ExplorePage() {
  const [stats, setStats] = useState<ProtocolStats | null>(null);
  const [links, setLinks] = useState<PaymentLink[]>([]);
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [s, l, r] = await Promise.all([
        fetchProtocolStats(),
        fetchRecentLinks(25),
        fetchRecentReceipts(25),
      ]);
      setStats(s);
      setLinks(l);
      setReceipts(r);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const linkTitleById = new Map(links.map((l) => [l.muxedId, l.title]));

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-12 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.03em] text-stone-950">
            Live{" "}
            <span className="font-editorial italic font-normal text-indigo-600 text-[38px] sm:text-[46px]">
              activity
            </span>
          </h1>
          <p className="text-sm text-stone-500 mt-1">
            Real payments and instant splits settled on Stellar Testnet.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/how-it-works"
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white hover:border-stone-900 px-4 py-2 text-xs font-bold text-stone-700 transition-colors"
          >
            <BookOpen className="h-3.5 w-3.5 text-indigo-600" />
            Methodology
          </Link>
          <button
            type="button"
            onClick={loadAll}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-full bg-slate-950 hover:bg-indigo-600 text-white px-4 py-2 text-xs font-bold transition-colors cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Minimal Metric Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="card-elevated rounded-[24px] p-6">
          <div className="text-xs font-semibold text-stone-400 uppercase tracking-wider">
            Active Links
          </div>
          <div className="mt-2 font-mono text-3xl font-bold text-stone-950 tabular-nums">
            {stats?.totalLinks ?? "—"}
          </div>
        </div>
        <div className="card-elevated rounded-[24px] p-6">
          <div className="text-xs font-semibold text-stone-400 uppercase tracking-wider">
            Completed Splits
          </div>
          <div className="mt-2 font-mono text-3xl font-bold text-emerald-700 tabular-nums">
            {stats?.totalReceipts ?? "—"}
          </div>
        </div>
        <div className="card-elevated rounded-[24px] p-6">
          <div className="text-xs font-semibold text-stone-400 uppercase tracking-wider">
            Direct Wallet Splits
          </div>
          <div className="mt-2 font-mono text-3xl font-bold text-indigo-600 tabular-nums">
            {stats?.totalDirectSettlements ?? "—"}
          </div>
        </div>
      </div>

      {/* Completed Payments Table */}
      <section className="card-elevated rounded-[28px] p-6 sm:p-7 space-y-4">
        <h2 className="text-lg font-bold text-stone-950">Recent Receipts</h2>
        {receipts.length === 0 ? (
          <div className="text-xs text-stone-500 py-8 text-center">
            {loading ? "Loading…" : "No completed payments yet."}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-stone-200 text-stone-400 uppercase tracking-wider text-[11px]">
                  <th className="py-3 pr-4 font-semibold">Receipt</th>
                  <th className="py-3 pr-4 font-semibold">Link</th>
                  <th className="py-3 pr-4 font-semibold">Method</th>
                  <th className="py-3 pr-4 font-semibold">Total</th>
                  <th className="py-3 pr-4 font-semibold">Payouts</th>
                  <th className="py-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {receipts.map((r) => (
                  <tr key={r.receiptId} className="hover:bg-stone-50/70">
                    <td className="py-4 pr-4 font-mono font-bold text-stone-950">
                      #{r.receiptId}
                    </td>
                    <td className="py-4 pr-4">
                      <div className="font-bold text-stone-950">
                        {linkTitleById.get(r.muxedId) || `Link #${r.muxedId}`}
                      </div>
                      <div className="text-[11px] text-stone-400">
                        {new Date(r.timestamp * 1000).toLocaleString()}
                      </div>
                    </td>
                    <td className="py-4 pr-4">
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                          r.rail === "AtomicCheckout"
                            ? "bg-indigo-50 text-indigo-700"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {r.rail === "AtomicCheckout" ? "1-Click" : "Direct Wallet"}
                      </span>
                      {r.externalTxHash && (
                        <div className="mt-1">
                          <a
                            href={explorerTxUrl(r.externalTxHash)}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[11px] text-indigo-600 hover:underline inline-flex items-center gap-0.5"
                          >
                            TX <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        </div>
                      )}
                    </td>
                    <td className="py-4 pr-4 font-mono font-bold text-stone-950 tabular-nums">
                      {stroopsToDisplay(r.totalAmount)} XLM
                    </td>
                    <td className="py-4 pr-4">
                      <div className="flex flex-wrap gap-1.5">
                        {r.payouts.map((p, idx) => (
                          <a
                            key={idx}
                            href={explorerAccountUrl(p.recipient)}
                            target="_blank"
                            rel="noreferrer"
                            className="font-mono text-[11px] bg-emerald-50 text-emerald-800 px-2.5 py-0.5 rounded-full hover:bg-emerald-100"
                          >
                            {truncateAddress(p.recipient, 4, 3)} +{stroopsToDisplay(p.amount)}
                          </a>
                        ))}
                      </div>
                    </td>
                    <td className="py-4 text-right">
                      <Link
                        href={`/pay/${r.muxedId}`}
                        className="font-bold text-stone-900 hover:text-indigo-600 inline-flex items-center gap-1"
                      >
                        Open <ArrowRight className="h-3 w-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* All Payment Links */}
      <section className="card-elevated rounded-[28px] p-6 sm:p-7 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-stone-950">Payment Links</h2>
          <Link
            href="/create"
            className="text-xs font-bold text-indigo-600 hover:underline"
          >
            + New Link
          </Link>
        </div>
        <div className="divide-y divide-stone-100">
          {links.map((l) => (
            <div
              key={l.muxedId}
              className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="font-bold text-stone-950">{l.title}</span>
                  <span
                    className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                      l.status === "Active"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-stone-100 text-stone-600"
                    }`}
                  >
                    {l.status === "Active" ? "Open" : l.status}
                  </span>
                </div>
                <div className="text-xs text-stone-500 mt-0.5">
                  {l.splits.length} recipients · {l.paidCount} paid
                </div>
              </div>

              <div className="flex items-center gap-4">
                <span className="font-mono text-sm font-bold text-stone-950 tabular-nums">
                  {l.amount === "0"
                    ? "Any Amount"
                    : `${stroopsToDisplay(l.amount)} XLM`}
                </span>
                <Link
                  href={`/pay/${l.muxedId}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-slate-950 hover:bg-indigo-600 text-white px-4 py-2 text-xs font-bold transition-colors"
                >
                  Pay <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
