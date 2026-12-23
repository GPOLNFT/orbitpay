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

export function ExploreClient({
  initialStats,
  initialLinks,
  initialReceipts,
}: {
  initialStats: ProtocolStats | null;
  initialLinks: PaymentLink[];
  initialReceipts: Receipt[];
}) {
  const [stats, setStats] = useState<ProtocolStats | null>(initialStats);
  const [links, setLinks] = useState<PaymentLink[]>(initialLinks);
  const [receipts, setReceipts] = useState<Receipt[]>(initialReceipts);
  const [loading, setLoading] = useState(initialStats === null);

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
    if (initialStats === null) {
      loadAll();
    }
  }, [initialStats, loadAll]);

  const linkTitleById = new Map(links.map((l) => [l.muxedId, l.title]));

  return (
    <div className="max-w-6xl mx-auto px-6 sm:px-8 py-12 space-y-10 text-left">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.025em] text-slate-950">
            Live Activity
          </h1>
          <p className="text-base text-slate-700">
            Real payments and instant splits settled on Stellar Testnet
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/how-it-works"
            className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-[#FAF9F5] hover:border-slate-950 px-5 py-2.5 text-sm font-bold text-slate-800 transition-colors"
          >
            <BookOpen className="h-4 w-4 text-indigo-600" />
            Methodology
          </Link>
          <button
            type="button"
            onClick={loadAll}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-full bg-slate-950 hover:bg-indigo-600 text-white px-5 py-2.5 text-sm font-bold transition-colors cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="card-elevated rounded-[24px] p-6">
          <div className="text-sm font-semibold text-slate-600">
            Total Payment Links
          </div>
          <div className="mt-2 font-mono text-3xl font-bold text-slate-950 tabular-nums">
            {stats ? stats.totalLinks : "…"}
          </div>
        </div>
        <div className="card-elevated rounded-[24px] p-6">
          <div className="text-sm font-semibold text-slate-600">
            Completed Split Payments
          </div>
          <div className="mt-2 font-mono text-3xl font-bold text-emerald-700 tabular-nums">
            {stats ? stats.totalReceipts : "…"}
          </div>
        </div>
        <div className="card-elevated rounded-[24px] p-6">
          <div className="text-sm font-semibold text-slate-600">
            Direct Wallet Splits
          </div>
          <div className="mt-2 font-mono text-3xl font-bold text-indigo-600 tabular-nums">
            {stats ? stats.totalDirectSettlements : "…"}
          </div>
        </div>
      </div>

      <section className="card-elevated rounded-[26px] p-7 space-y-5">
        <h2 className="text-xl font-bold text-slate-950">Recent Receipts</h2>
        {receipts.length === 0 ? (
          <div className="text-sm text-slate-700 py-8">
            {loading ? "Loading receipts" : "No completed payments yet"}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-600 uppercase tracking-wider text-xs">
                  <th className="py-3.5 pr-4 font-bold">Receipt</th>
                  <th className="py-3.5 pr-4 font-bold">Payment Link</th>
                  <th className="py-3.5 pr-4 font-bold">Method</th>
                  <th className="py-3.5 pr-4 font-bold">Total</th>
                  <th className="py-3.5 pr-4 font-bold">Payouts</th>
                  <th className="py-3.5 font-bold text-right">Page</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {receipts.map((r) => (
                  <tr key={r.receiptId} className="hover:bg-slate-50">
                    <td className="py-4 pr-4 font-mono font-bold text-slate-950">
                      #{r.receiptId}
                    </td>
                    <td className="py-4 pr-4">
                      <div className="font-bold text-slate-950">
                        {linkTitleById.get(r.muxedId) || `Link #${r.muxedId}`}
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5">
                        {new Date(r.timestamp * 1000).toLocaleString()}
                      </div>
                    </td>
                    <td className="py-4 pr-4">
                      <span
                        className={`text-[13px] font-bold px-3 py-1 rounded-full ${
                          r.rail === "AtomicCheckout"
                            ? "bg-indigo-50 text-indigo-700"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {r.rail === "AtomicCheckout" ? "Instant Pay" : "Direct Wallet"}
                      </span>
                      {r.externalTxHash && (
                        <div className="mt-1.5">
                          <a
                            href={explorerTxUrl(r.externalTxHash)}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs font-semibold text-indigo-600 hover:underline inline-flex items-center gap-1"
                          >
                            Verify TX <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      )}
                    </td>
                    <td className="py-4 pr-4 font-mono font-bold text-slate-950 tabular-nums">
                      {stroopsToDisplay(r.totalAmount)} XLM
                    </td>
                    <td className="py-4 pr-4">
                      <div className="flex flex-wrap gap-2">
                        {r.payouts.map((p, idx) => (
                          <a
                            key={idx}
                            href={explorerAccountUrl(p.recipient)}
                            target="_blank"
                            rel="noreferrer"
                            className="font-mono text-[13px] font-semibold bg-emerald-50 text-emerald-800 px-2.5 py-1 rounded-full hover:bg-emerald-100"
                          >
                            {truncateAddress(p.recipient, 4, 3)} +{stroopsToDisplay(p.amount)}
                          </a>
                        ))}
                      </div>
                    </td>
                    <td className="py-4 text-right">
                      <Link
                        href={`/pay/${r.muxedId}`}
                        className="font-bold text-slate-950 hover:text-indigo-600 inline-flex items-center gap-1"
                      >
                        Open <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card-elevated rounded-[26px] p-7 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-950">Payment Links</h2>
          <Link
            href="/create"
            className="text-sm font-bold text-indigo-600 hover:underline"
          >
            New Link
          </Link>
        </div>
        <div className="divide-y divide-slate-100">
          {links.map((l) => (
            <div
              key={l.muxedId}
              className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-3">
                  <span className="text-base font-bold text-slate-950">
                    {l.title}
                  </span>
                  <span
                    className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                      l.status === "Active"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {l.status === "Active" ? "Open" : l.status}
                  </span>
                </div>
                <div className="text-sm text-slate-700 mt-1">
                  {l.splits.length} recipients, {l.paidCount} paid
                </div>
              </div>

              <div className="flex items-center gap-5">
                <span className="font-mono text-base font-bold text-slate-950 tabular-nums">
                  {l.amount === "0"
                    ? "Any Amount"
                    : `${stroopsToDisplay(l.amount)} XLM`}
                </span>
                <Link
                  href={`/pay/${l.muxedId}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-slate-950 hover:bg-indigo-600 text-white px-5 py-2.5 text-sm font-bold transition-colors"
                >
                  Pay <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
