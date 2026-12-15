"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  QrCode,
  RefreshCw,
  SearchCode,
  Send,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import {
  displayToStroops,
  explorerAccountUrl,
  explorerTxUrl,
  stroopsToDisplay,
  truncateAddress,
} from "@/lib/stellar/config";
import {
  fetchLinkReceipts,
  fetchPaymentLink,
  payMuxedOnChain,
  sendDirectTransferToWOnChain,
  settleDirectDepositOnChain,
} from "@/lib/stellar/contract";
import type {
  DetectedMuxedDeposit,
  PaymentLink,
  Receipt,
} from "@/lib/stellar/types";
import { useWallet } from "@/components/WalletProvider";
import { SplitFlowBar } from "@/components/SplitFlowBar";
import { CopyButton } from "@/components/CopyButton";

export default function PayLinkPage() {
  const params = useParams();
  const muxedId = String(params?.id || "").trim();
  const { wallet, connectQuickTestnet, getSigner, refreshBalance } = useWallet();

  const [link, setLink] = useState<PaymentLink | null>(null);
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"instant" | "wallet">("instant");
  const [customAmount, setCustomAmount] = useState("10");
  const [showTech, setShowTech] = useState(false);

  const [paying, setPaying] = useState(false);
  const [payStep, setPayStep] = useState<string | null>(null);
  const [payError, setPayError] = useState<string | null>(null);
  const [lastTx, setLastTx] = useState<{
    txHash: string;
    receiptId: string;
    rail: "AtomicCheckout" | "DirectMuxed";
  } | null>(null);

  const [deposits, setDeposits] = useState<DetectedMuxedDeposit[]>([]);
  const [scanning, setScanning] = useState(false);
  const [sendingDirect, setSendingDirect] = useState(false);
  const [settlingHash, setSettlingHash] = useState<string | null>(null);
  const [directError, setDirectError] = useState<string | null>(null);
  const [directSentHash, setDirectSentHash] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!muxedId || !/^\d+$/.test(muxedId)) {
      setLoading(false);
      return;
    }
    try {
      const [fetchedLink, fetchedReceipts] = await Promise.all([
        fetchPaymentLink(muxedId),
        fetchLinkReceipts(muxedId).catch(() => []),
      ]);
      setLink(fetchedLink);
      setReceipts(fetchedReceipts);
    } finally {
      setLoading(false);
    }
  }, [muxedId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const scanDirectDeposits = useCallback(async () => {
    if (!link) return;
    setScanning(true);
    setDirectError(null);
    try {
      const res = await fetch(
        `/api/events/muxed?muxedId=${encodeURIComponent(
          link.muxedId
        )}&token=${encodeURIComponent(link.token)}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not check for incoming payments.");
      setDeposits(data.deposits || []);
    } catch (err) {
      setDirectError(
        err instanceof Error ? err.message : "Could not check for incoming payments."
      );
    } finally {
      setScanning(false);
    }
  }, [link]);

  useEffect(() => {
    if (tab === "wallet" && link) {
      scanDirectDeposits();
    }
  }, [tab, link, scanDirectDeposits]);

  function resolveAmountStroops(): bigint {
    if (!link) throw new Error("Link not loaded.");
    if (link.amount !== "0") return BigInt(link.amount);
    const val = displayToStroops(customAmount);
    if (val <= 0n) throw new Error("Amount must be greater than 0.");
    return val;
  }

  async function ensureSigner() {
    if (wallet) {
      return { publicKey: wallet.publicKey, signTx: getSigner() };
    }
    const fresh = await connectQuickTestnet();
    const { getWalletSigner } = await import("@/lib/stellar/wallet");
    return { publicKey: fresh.publicKey, signTx: getWalletSigner(fresh) };
  }

  async function handleInstantPay() {
    if (!link) return;
    setPayError(null);
    setLastTx(null);

    let amountStroops: bigint;
    try {
      amountStroops = resolveAmountStroops();
    } catch (err) {
      setPayError(err instanceof Error ? err.message : "Invalid amount.");
      return;
    }

    setPaying(true);
    try {
      setPayStep("Connecting wallet…");
      const { publicKey, signTx } = await ensureSigner();

      setPayStep("Sending & splitting across recipients…");
      const result = await payMuxedOnChain({
        payer: publicKey,
        wAddress: link.wAddress,
        amountStroops,
        signTx,
      });

      setLastTx({
        txHash: result.txHash,
        receiptId: result.receiptId,
        rail: "AtomicCheckout",
      });
      setPayStep(null);
      await Promise.all([loadData(), refreshBalance()]);
    } catch (err) {
      setPayError(err instanceof Error ? err.message : "Payment failed.");
      setPayStep(null);
    } finally {
      setPaying(false);
    }
  }

  async function handleSendDirect() {
    if (!link) return;
    setDirectError(null);
    setDirectSentHash(null);

    let amountStroops: bigint;
    try {
      amountStroops = resolveAmountStroops();
    } catch (err) {
      setDirectError(err instanceof Error ? err.message : "Invalid amount.");
      return;
    }

    setSendingDirect(true);
    try {
      const { publicKey, signTx } = await ensureSigner();
      const { txHash } = await sendDirectTransferToWOnChain({
        payer: publicKey,
        tokenContractId: link.token,
        wAddress: link.wAddress,
        amountStroops,
        signTx,
      });
      setDirectSentHash(txHash);
      await refreshBalance();
      setTimeout(() => {
        scanDirectDeposits();
      }, 1500);
    } catch (err) {
      setDirectError(
        err instanceof Error ? err.message : "Direct transfer failed."
      );
    } finally {
      setSendingDirect(false);
    }
  }

  async function handleCompleteSplit(deposit: DetectedMuxedDeposit) {
    if (!link) return;
    setDirectError(null);
    setSettlingHash(deposit.txHash);
    try {
      const attRes = await fetch("/api/attest-deposit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          txHash: deposit.txHash,
          muxedId: link.muxedId,
        }),
      });
      const att = await attRes.json();
      if (!attRes.ok) {
        throw new Error(att.error || "Could not verify incoming deposit.");
      }

      const { publicKey, signTx } = await ensureSigner();
      const settled = await settleDirectDepositOnChain({
        submitter: publicKey,
        muxedId: att.muxedId,
        amountStroops: BigInt(att.amount),
        payer: att.payer || null,
        depositTxHashHex: att.depositTxHash,
        signatureHex: att.signatureHex,
        signTx,
      });

      setLastTx({
        txHash: settled.txHash,
        receiptId: settled.receiptId,
        rail: "DirectMuxed",
      });
      await Promise.all([loadData(), scanDirectDeposits(), refreshBalance()]);
    } catch (err) {
      setDirectError(
        err instanceof Error ? err.message : "Could not complete split."
      );
    } finally {
      setSettlingHash(null);
    }
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-5 sm:px-8 py-16">
        <div className="card-elevated rounded-[32px] h-96 animate-pulse bg-stone-100/80" />
      </div>
    );
  }

  if (!link) {
    return (
      <div className="max-w-2xl mx-auto px-5 sm:px-8 py-20 text-center space-y-5">
        <h1 className="text-3xl font-extrabold text-stone-950">
          Payment Link Not Found
        </h1>
        <Link
          href="/create"
          className="inline-flex items-center gap-2 rounded-full bg-slate-950 text-white px-6 py-3 text-sm font-bold"
        >
          Create a Payment Link
        </Link>
      </div>
    );
  }

  const isExpired =
    link.expiresAt > 0 && Math.floor(Date.now() / 1000) > link.expiresAt;
  const canPay = link.status === "Active" && !isExpired;
  let previewStroops: bigint | null = null;
  try {
    previewStroops =
      link.amount !== "0" ? BigInt(link.amount) : displayToStroops(customAmount);
  } catch {
    previewStroops = null;
  }

  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/pay/${link.muxedId}`
      : `/pay/${link.muxedId}`;

  return (
    <div className="pb-12">
      {/* Luxury Obsidian Top Header Band */}
      <div className="obsidian-hero text-white pt-8 pb-24 border-b border-white/10">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 space-y-6">
          <div className="flex items-center justify-between gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              OrbitPay
            </Link>
            <CopyButton
              value={shareUrl}
              label="Share Link"
              className="!bg-white/10 !border-white/15 !text-white hover:!bg-white/20"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5 mb-2">
                <span
                  className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                    canPay
                      ? "bg-emerald-400/15 text-emerald-300 border border-emerald-400/25"
                      : "bg-white/10 text-slate-300"
                  }`}
                >
                  {isExpired
                    ? "Expired"
                    : link.status === "Active"
                    ? "Ready to Pay"
                    : link.status}
                </span>
                <span className="text-xs text-slate-400">
                  {link.mode === "ReusableLink" ? "Reusable Link" : "One-Time Invoice"}
                </span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                {link.title}
              </h1>
            </div>

            <div className="sm:text-right">
              <div className="text-xs text-slate-400">Amount Due</div>
              <div className="font-mono text-3xl sm:text-4xl font-bold text-white tabular-nums mt-0.5">
                {link.amount === "0"
                  ? "Any Amount"
                  : `${stroopsToDisplay(link.amount)} XLM`}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Main Checkout Grid */}
      <div className="max-w-5xl mx-auto px-5 sm:px-8 -mt-14 space-y-8">
        {lastTx && (
          <div className="rounded-[26px] border-2 border-emerald-300 bg-emerald-50 p-6 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                  Payment Complete · Receipt #{lastTx.receiptId}
                </div>
                <div className="text-lg font-bold text-stone-950 mt-0.5">
                  Split delivered across {link.splits.length} recipients.
                </div>
              </div>
            </div>
            <a
              href={explorerTxUrl(lastTx.txHash)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white px-5 py-2.5 text-xs font-bold shrink-0"
            >
              Verify on Stellar
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        )}

        <div className="grid lg:grid-cols-12 gap-7 items-start">
          {/* Left: Split Card */}
          <div className="lg:col-span-5 card-elevated rounded-[28px] p-6 sm:p-7 space-y-6">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-stone-400">
                Automatic Split
              </div>
              <div className="text-sm font-semibold text-stone-900 mt-1">
                {link.paidCount} completed · {stroopsToDisplay(link.totalCollected)} XLM received
              </div>
            </div>

            <SplitFlowBar
              splits={link.splits}
              amountStroops={previewStroops}
            />

            <div className="pt-4 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setShowTech((v) => !v)}
                className="w-full flex items-center justify-between text-xs font-semibold text-stone-500 hover:text-stone-900 cursor-pointer"
              >
                <span>Technical details</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${
                    showTech ? "rotate-180" : ""
                  }`}
                />
              </button>

              {showTech && (
                <div className="mt-3 code-surface rounded-2xl p-4 space-y-2 text-[11px]">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">CAP-0084 ID #{link.muxedId}</span>
                    <Link
                      href={`/inspector?w=${encodeURIComponent(link.wAddress)}`}
                      className="text-emerald-300 hover:underline inline-flex items-center gap-1"
                    >
                      <SearchCode className="h-3 w-3" />
                      Inspect
                    </Link>
                  </div>
                  <div className="font-mono text-emerald-300 break-all leading-relaxed">
                    {link.wAddress}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: Payment Terminal */}
          <div className="lg:col-span-7 card-elevated rounded-[28px] p-6 sm:p-8 space-y-6">
            <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-full bg-stone-100">
              <button
                type="button"
                onClick={() => setTab("instant")}
                className={`py-2.5 px-4 rounded-full text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  tab === "instant"
                    ? "bg-white text-stone-950 shadow-sm"
                    : "text-stone-500 hover:text-stone-900"
                }`}
              >
                <Zap className="h-4 w-4 text-indigo-600" />
                Pay Now
              </button>
              <button
                type="button"
                onClick={() => setTab("wallet")}
                className={`py-2.5 px-4 rounded-full text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  tab === "wallet"
                    ? "bg-white text-stone-950 shadow-sm"
                    : "text-stone-500 hover:text-stone-900"
                }`}
              >
                <QrCode className="h-4 w-4 text-emerald-600" />
                QR / Wallet
              </button>
            </div>

            {link.amount === "0" && canPay && (
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-2">
                  Choose Amount (XLM)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customAmount}
                    onChange={(e) => setCustomAmount(e.target.value)}
                    className="flex-1 rounded-2xl border border-stone-200 px-4 py-3 text-base font-mono font-bold text-stone-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
                  />
                  {["5", "10", "25", "50"].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setCustomAmount(preset)}
                      className="px-3.5 py-2 rounded-2xl border border-stone-200 bg-stone-50 hover:bg-stone-950 hover:text-white text-xs font-mono font-bold text-stone-700 transition-colors cursor-pointer"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {tab === "instant" ? (
              <div className="space-y-5">
                <div className="rounded-2xl bg-stone-50 border border-stone-200/80 p-4 text-xs sm:text-sm text-stone-600 flex items-center gap-3">
                  <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0" />
                  <span>
                    <strong className="text-stone-950">No memo needed.</strong>{" "}
                    One click pays and splits instantly.
                  </span>
                </div>

                {payStep && (
                  <div className="rounded-2xl bg-slate-950 text-white px-4 py-3.5 text-xs font-medium flex items-center gap-3">
                    <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
                    {payStep}
                  </div>
                )}

                {payError && (
                  <div className="rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs px-4 py-3">
                    {payError}
                  </div>
                )}

                <button
                  type="button"
                  disabled={!canPay || paying}
                  onClick={handleInstantPay}
                  className="w-full inline-flex items-center justify-center gap-2.5 rounded-full bg-slate-950 hover:bg-indigo-600 disabled:opacity-50 text-white py-4 px-6 text-sm sm:text-base font-bold shadow-[0_12px_28px_-8px_rgba(15,23,42,0.45)] transition-all cursor-pointer"
                >
                  <Sparkles className="h-4 w-4 text-emerald-300" />
                  {!canPay
                    ? `Invoice ${isExpired ? "Expired" : link.status}`
                    : paying
                    ? "Processing…"
                    : wallet
                    ? `Pay ${
                        previewStroops
                          ? stroopsToDisplay(previewStroops)
                          : customAmount
                      } XLM`
                    : `Pay ${
                        previewStroops
                          ? stroopsToDisplay(previewStroops)
                          : customAmount
                      } XLM (Free Demo Wallet)`}
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-2xl border border-stone-200 bg-stone-50/80 p-4 flex flex-col sm:flex-row items-center gap-4">
                  <div className="bg-white p-2.5 rounded-2xl border border-stone-200 shrink-0">
                    <QRCodeSVG value={link.wAddress} size={96} level="M" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-2 w-full">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-stone-900">
                        Memo-less Invoice Address
                      </span>
                      <CopyButton value={link.wAddress} label="Copy" />
                    </div>
                    <div className="font-mono text-[11px] text-stone-600 break-all bg-white border border-stone-200 rounded-xl p-2.5">
                      {link.wAddress}
                    </div>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={!canPay || sendingDirect}
                    onClick={handleSendDirect}
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-stone-900 bg-white hover:bg-slate-950 hover:text-white disabled:opacity-50 text-stone-950 py-3 px-4 text-xs font-bold transition-colors cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {sendingDirect ? "Sending…" : "Test Direct Send"}
                  </button>
                  <button
                    type="button"
                    onClick={scanDirectDeposits}
                    disabled={scanning}
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-900 py-3 px-4 text-xs font-bold transition-colors cursor-pointer"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${scanning ? "animate-spin" : ""}`}
                    />
                    {scanning ? "Checking…" : "Check for Payment"}
                  </button>
                </div>

                {directSentHash && (
                  <div className="text-xs font-mono text-emerald-700 flex items-center justify-between bg-emerald-50 px-4 py-2.5 rounded-xl">
                    <span>Sent: {truncateAddress(directSentHash, 8, 6)}</span>
                    <a
                      href={explorerTxUrl(directSentHash)}
                      target="_blank"
                      rel="noreferrer"
                      className="underline inline-flex items-center gap-1"
                    >
                      Explorer <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                )}

                {directError && (
                  <div className="rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs px-4 py-2.5">
                    {directError}
                  </div>
                )}

                {deposits.length > 0 && (
                  <div className="space-y-2 pt-1">
                    {deposits.map((dep) => (
                      <div
                        key={dep.txHash}
                        className="rounded-2xl border border-stone-200 bg-stone-50 p-3.5 flex items-center justify-between gap-3"
                      >
                        <div className="text-xs">
                          <div className="font-mono font-bold text-stone-950">
                            {stroopsToDisplay(dep.amount)} XLM received
                          </div>
                          <div className="font-mono text-[11px] text-stone-500">
                            {truncateAddress(dep.txHash, 7, 5)}
                          </div>
                        </div>
                        {dep.settled ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Split Done
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={!canPay || settlingHash === dep.txHash}
                            onClick={() => handleCompleteSplit(dep)}
                            className="rounded-full bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-1.5 text-xs font-bold cursor-pointer"
                          >
                            {settlingHash === dep.txHash
                              ? "Splitting…"
                              : "Complete Split"}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Clean Receipts Ledger */}
        <section className="card-elevated rounded-[28px] p-6 sm:p-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-stone-950">
              Receipts ({receipts.length})
            </h2>
            <button
              type="button"
              onClick={loadData}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-stone-950 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
          </div>

          {receipts.length === 0 ? (
            <div className="text-xs text-stone-500 py-6 text-center bg-stone-50 rounded-2xl">
              No payments yet. Click Pay Now above to test an instant split.
            </div>
          ) : (
            <div className="space-y-3">
              {receipts.map((r) => (
                <div
                  key={r.receiptId}
                  className="rounded-2xl border border-stone-200/80 bg-stone-50/70 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs font-bold text-stone-950">
                        Receipt #{r.receiptId}
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                          r.rail === "AtomicCheckout"
                            ? "bg-indigo-50 text-indigo-700"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {r.rail === "AtomicCheckout" ? "1-Click" : "Direct Wallet"}
                      </span>
                    </div>
                    <div className="font-mono text-base font-bold text-stone-950 tabular-nums">
                      {stroopsToDisplay(r.totalAmount)} XLM
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-2">
                    {r.payouts.map((p, idx) => (
                      <div
                        key={`${p.recipient}-${idx}`}
                        className="rounded-xl bg-white border border-stone-200/80 px-3.5 py-2 flex items-center justify-between text-xs"
                      >
                        <a
                          href={explorerAccountUrl(p.recipient)}
                          target="_blank"
                          rel="noreferrer"
                          className="font-mono text-stone-600 hover:text-indigo-600"
                        >
                          {truncateAddress(p.recipient, 5, 4)}
                        </a>
                        <span className="font-mono font-bold text-emerald-700 tabular-nums">
                          +{stroopsToDisplay(p.amount)} XLM
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
