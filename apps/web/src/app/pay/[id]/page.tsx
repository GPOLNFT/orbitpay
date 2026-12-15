"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Radio,
  RefreshCw,
  SearchCode,
  Send,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import {
  STELLAR_CONFIG,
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
  const [tab, setTab] = useState<"atomic" | "direct">("atomic");
  const [customAmount, setCustomAmount] = useState("10");

  // Rail A states
  const [paying, setPaying] = useState(false);
  const [payStep, setPayStep] = useState<string | null>(null);
  const [payError, setPayError] = useState<string | null>(null);
  const [lastTx, setLastTx] = useState<{
    txHash: string;
    receiptId: string;
    rail: "AtomicCheckout" | "DirectMuxed";
  } | null>(null);

  // Rail B states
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
      if (!res.ok) throw new Error(data.error || "Event scan failed.");
      setDeposits(data.deposits || []);
    } catch (err) {
      setDirectError(
        err instanceof Error ? err.message : "Could not scan RPC events."
      );
    } finally {
      setScanning(false);
    }
  }, [link]);

  useEffect(() => {
    if (tab === "direct" && link) {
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

  async function handleAtomicPay() {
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
      setPayStep("Connecting signer & preparing CAP-0084 transaction…");
      const { publicKey, signTx } = await ensureSigner();

      setPayStep("Executing atomic SAC transfer to W… & splitting across recipients…");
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

  async function handleSendRawDirectW() {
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
      // Give RPC 1.5s to index the ledger event, then scan automatically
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

  async function handleAttestAndSettle(deposit: DetectedMuxedDeposit) {
    if (!link) return;
    setDirectError(null);
    setSettlingHash(deposit.txHash);
    try {
      // 1. Ask server attestor to independently verify txHash on Stellar RPC & sign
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
        throw new Error(att.error || "Deposit attestation failed.");
      }

      // 2. Submit on-chain settle_direct_deposit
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
        err instanceof Error ? err.message : "Settlement failed."
      );
    } finally {
      setSettlingHash(null);
    }
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16">
        <div className="card-elevated rounded-3xl h-96 animate-pulse bg-slate-100/70" />
      </div>
    );
  }

  if (!link) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-slate-950">
          Payment Link #{muxedId} Not Found
        </h1>
        <p className="text-sm text-slate-600">
          This CAP-0084 muxed ID does not exist on the deployed OrbitPay Testnet contract.
        </p>
        <Link
          href="/create"
          className="inline-flex items-center gap-2 rounded-xl bg-slate-950 text-white px-5 py-2.5 text-sm font-semibold"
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
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/explore"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Live Proof
        </Link>
        <div className="flex items-center gap-2">
          <CopyButton value={shareUrl} label="Share Checkout Link" />
          <Link
            href={`/inspector?w=${encodeURIComponent(link.wAddress)}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
          >
            <SearchCode className="h-3.5 w-3.5 text-indigo-600" />
            Inspect W…
          </Link>
        </div>
      </div>

      {/* Main Checkout Grid */}
      <div className="grid lg:grid-cols-12 gap-7 items-start">
        {/* Left: Invoice Summary & W... Identity */}
        <div className="lg:col-span-5 space-y-5">
          <div className="card-elevated rounded-3xl p-6 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg">
                Muxed ID #{link.muxedId}
              </span>
              <span
                className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                  canPay
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {isExpired ? "Expired" : link.status} ·{" "}
                {link.mode === "ReusableLink" ? "Reusable" : "Single Invoice"}
              </span>
            </div>

            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-950">
                {link.title}
              </h1>
              <div className="mt-2 font-mono text-3xl font-extrabold text-slate-950 tabular-nums">
                {link.amount === "0"
                  ? "Open Amount"
                  : `${stroopsToDisplay(link.amount)} XLM`}
              </div>
              <div className="mt-1.5 text-xs text-slate-500">
                Created by{" "}
                <a
                  href={explorerAccountUrl(link.creator)}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-slate-700 hover:text-indigo-600 underline"
                >
                  {truncateAddress(link.creator, 6, 5)}
                </a>
                {" · "}
                {link.paidCount} paid ({stroopsToDisplay(link.totalCollected)} XLM total)
              </div>
            </div>

            {/* Transparent Split Breakdown */}
            <div className="pt-4 border-t border-slate-100">
              <div className="text-xs font-semibold text-slate-700 mb-3">
                Automatic On-Chain Split Distribution
              </div>
              <SplitFlowBar
                splits={link.splits}
                amountStroops={previewStroops}
              />
            </div>

            {/* CAP-0084 W... Address & QR */}
            <div className="code-surface rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  CAP-0084 W… Address (Zero Memo)
                </span>
                <CopyButton value={link.wAddress} label="Copy W…" />
              </div>
              <div className="flex items-center gap-4">
                <div className="bg-white p-2 rounded-xl shrink-0">
                  <QRCodeSVG value={link.wAddress} size={84} level="M" />
                </div>
                <div className="min-w-0 space-y-1.5">
                  <div className="font-mono text-[11px] text-emerald-300 break-all leading-relaxed">
                    {link.wAddress}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Scan or send XLM SAC directly — memo field is never needed.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Dual-Rail Interactive Payment Terminal */}
        <div className="lg:col-span-7 space-y-5">
          {lastTx && (
            <div className="rounded-3xl border-2 border-emerald-300 bg-emerald-50/70 p-6 space-y-3">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-mono font-bold uppercase text-emerald-800">
                    Settlement Confirmed · Receipt #{lastTx.receiptId} (
                    {lastTx.rail === "AtomicCheckout"
                      ? "Rail A · Atomic"
                      : "Rail B · Direct W…"}
                    )
                  </div>
                  <h2 className="text-lg font-bold text-slate-950 mt-0.5">
                    Payment split across {link.splits.length} recipient
                    {link.splits.length > 1 ? "s" : ""} with zero stroops lost!
                  </h2>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <a
                      href={explorerTxUrl(lastTx.txHash)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-3.5 py-2 text-xs font-semibold"
                    >
                      Verify Transaction on Stellar Expert
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                    <span className="font-mono text-[11px] text-emerald-900/80">
                      {truncateAddress(lastTx.txHash, 10, 8)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="card-elevated rounded-3xl p-6 sm:p-7 space-y-6">
            {/* Rail Switcher */}
            <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-slate-100">
              <button
                type="button"
                onClick={() => setTab("atomic")}
                className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  tab === "atomic"
                    ? "bg-white text-slate-950 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Zap className="h-4 w-4 text-indigo-600" />
                Rail A: Atomic Pay
              </button>
              <button
                type="button"
                onClick={() => setTab("direct")}
                className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  tab === "direct"
                    ? "bg-white text-slate-950 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Radio className="h-4 w-4 text-emerald-600" />
                Rail B: Direct W… Transfer
              </button>
            </div>

            {/* Open Amount Input */}
            {link.amount === "0" && canPay && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Choose Amount to Send (XLM)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customAmount}
                    onChange={(e) => setCustomAmount(e.target.value)}
                    className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-mono text-slate-900"
                  />
                  {["5", "10", "25", "50"].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setCustomAmount(preset)}
                      className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-mono font-semibold text-slate-700 cursor-pointer"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {tab === "atomic" ? (
              <div className="space-y-4">
                <div className="rounded-2xl bg-indigo-50/60 border border-indigo-100 p-4 text-xs text-indigo-950 space-y-1.5">
                  <div className="font-semibold flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-indigo-600" />
                    100% Trustless Single-Transaction Settlement
                  </div>
                  <p className="text-indigo-900/80 leading-relaxed">
                    Calls <code className="font-mono">pay_muxed(payer, W…, amount)</code>. Inside one atomic Soroban transaction, Stellar executes the native CAP-0084 SAC transfer (emitting{" "}
                    <code className="font-mono">to_muxed_id: {link.muxedId}</code>) and immediately distributes exact shares to every recipient.
                  </p>
                </div>

                {payStep && (
                  <div className="rounded-xl bg-slate-900 text-slate-100 px-4 py-3 text-xs font-mono flex items-center gap-2.5">
                    <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
                    {payStep}
                  </div>
                )}

                {payError && (
                  <div className="rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs px-4 py-3">
                    {payError}
                  </div>
                )}

                <button
                  type="button"
                  disabled={!canPay || paying}
                  onClick={handleAtomicPay}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 hover:bg-indigo-600 disabled:opacity-50 text-white py-3.5 px-5 text-sm font-semibold shadow-sm transition-colors cursor-pointer"
                >
                  <Sparkles className="h-4 w-4" />
                  {!canPay
                    ? `Invoice is ${isExpired ? "Expired" : link.status}`
                    : paying
                    ? "Settling on Stellar Testnet…"
                    : wallet
                    ? `Pay ${
                        previewStroops
                          ? stroopsToDisplay(previewStroops)
                          : customAmount
                      } XLM Atomically`
                    : `1-Click Demo Wallet & Pay ${
                        previewStroops
                          ? stroopsToDisplay(previewStroops)
                          : customAmount
                      } XLM`}
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-2xl bg-emerald-50/60 border border-emerald-200/70 p-4 text-xs text-emerald-950 space-y-1.5">
                  <div className="font-semibold flex items-center gap-1.5">
                    <Radio className="h-4 w-4 text-emerald-600" />
                    True External Memo-less Deposit + RPC Event Attestation
                  </div>
                  <p className="text-emerald-900/80 leading-relaxed">
                    Send XLM directly to <code className="font-mono">{truncateAddress(link.wAddress, 8, 6)}</code> via a raw SAC <code className="font-mono">transfer</code> without calling OrbitPay at all. Our RPC watcher detects{" "}
                    <code className="font-mono">to_muxed_id: {link.muxedId}</code>, signs an Ed25519 proof, and settles the split on-chain with replay protection.
                  </p>
                </div>

                {/* Step 1: Send Raw Direct SAC Transfer */}
                <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">
                      Step 1 — Send Raw SAC Transfer to W… (No OrbitPay Call)
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={!canPay || sendingDirect}
                    onClick={handleSendRawDirectW}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-900 bg-white hover:bg-slate-900 hover:text-white disabled:opacity-50 text-slate-900 py-2.5 px-4 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {sendingDirect
                      ? "Sending raw SAC transfer to W… "
                      : `Send Direct ${
                          previewStroops
                            ? stroopsToDisplay(previewStroops)
                            : customAmount
                        } XLM to W…`}
                  </button>
                  {directSentHash && (
                    <div className="text-[11px] font-mono text-emerald-700 flex items-center justify-between bg-emerald-50 px-3 py-2 rounded-lg">
                      <span>Direct W… TX sent: {truncateAddress(directSentHash, 8, 6)}</span>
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
                </div>

                {/* Step 2: Live RPC Watcher */}
                <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">
                      Step 2 — Detected Direct W… Deposits (Stellar RPC Events)
                    </span>
                    <button
                      type="button"
                      onClick={scanDirectDeposits}
                      disabled={scanning}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${scanning ? "animate-spin" : ""}`}
                      />
                      {scanning ? "Scanning…" : "Scan RPC"}
                    </button>
                  </div>

                  {directError && (
                    <div className="rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs px-3 py-2">
                      {directError}
                    </div>
                  )}

                  {deposits.length === 0 ? (
                    <div className="text-xs text-slate-500 py-4 text-center bg-slate-50 rounded-xl">
                      No direct raw W… deposits detected in recent ledgers yet. Click Step 1 above or send from any Protocol 30 wallet.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {deposits.map((dep) => (
                        <div
                          key={dep.txHash}
                          className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="space-y-0.5 text-xs">
                            <div className="font-mono font-bold text-slate-900">
                              {stroopsToDisplay(dep.amount)} XLM{" "}
                              <span className="text-[11px] font-normal text-slate-500">
                                · Ledger #{dep.ledger}
                              </span>
                            </div>
                            <div className="font-mono text-[11px] text-slate-500">
                              TX: {truncateAddress(dep.txHash, 8, 6)}
                              {dep.from && ` · From ${truncateAddress(dep.from, 4, 4)}`}
                            </div>
                          </div>
                          {dep.settled ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Settled
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={!canPay || settlingHash === dep.txHash}
                              onClick={() => handleAttestAndSettle(dep)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white px-3 py-1.5 text-xs font-semibold cursor-pointer"
                            >
                              {settlingHash === dep.txHash
                                ? "Attesting & Splitting…"
                                : "Verify & Settle Split"}
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Immutable On-Chain Receipts */}
      <section className="card-elevated rounded-3xl p-6 sm:p-7 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-950">
              On-Chain Settlement Receipts ({receipts.length})
            </h2>
            <p className="text-xs text-slate-500">
              Permanently recorded in OrbitPay contract storage on Stellar Testnet.
            </p>
          </div>
          <button
            type="button"
            onClick={loadData}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-950 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>

        {receipts.length === 0 ? (
          <div className="text-xs text-slate-500 py-6 text-center bg-slate-50 rounded-2xl">
            No settled receipts for this link yet. Be the first to test a live W… payment above!
          </div>
        ) : (
          <div className="space-y-3">
            {receipts.map((r) => (
              <div
                key={r.receiptId}
                className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-950">
                      Receipt #{r.receiptId}
                    </span>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                        r.rail === "AtomicCheckout"
                          ? "bg-indigo-50 text-indigo-700"
                          : "bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {r.rail === "AtomicCheckout"
                        ? "Rail A · Atomic Checkout"
                        : "Rail B · Direct W… Attested"}
                    </span>
                  </div>
                  <div className="font-mono text-sm font-bold text-slate-950 tabular-nums">
                    {stroopsToDisplay(r.totalAmount)} XLM
                  </div>
                </div>

                <div className="grid sm:grid-cols-3 gap-2">
                  {r.payouts.map((p, idx) => (
                    <div
                      key={`${p.recipient}-${idx}`}
                      className="rounded-xl bg-white border border-slate-200/80 px-3 py-2 flex items-center justify-between text-xs"
                    >
                      <a
                        href={explorerAccountUrl(p.recipient)}
                        target="_blank"
                        rel="noreferrer"
                        className="font-mono text-slate-600 hover:text-indigo-600"
                      >
                        {truncateAddress(p.recipient, 5, 4)}
                      </a>
                      <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                        +{stroopsToDisplay(p.amount)} XLM
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span>
                    {r.payer ? `Payer: ${truncateAddress(r.payer, 6, 5)}` : "Direct external deposit"}
                    {" · "}
                    {new Date(r.timestamp * 1000).toLocaleString()}
                  </span>
                  {r.externalTxHash && (
                    <a
                      href={explorerTxUrl(r.externalTxHash)}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono text-indigo-600 hover:underline inline-flex items-center gap-1"
                    >
                      Deposit TX {truncateAddress(r.externalTxHash, 6, 5)}{" "}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
