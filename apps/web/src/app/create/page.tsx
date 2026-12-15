"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { StrKey } from "@stellar/stellar-sdk";
import {
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  STELLAR_CONFIG,
  displayToStroops,
  explorerTxUrl,
} from "@/lib/stellar/config";
import { createPaymentLinkOnChain } from "@/lib/stellar/contract";
import { encodeWAddress } from "@/lib/stellar/muxed";
import type { LinkMode, SplitRule } from "@/lib/stellar/types";
import { useWallet } from "@/components/WalletProvider";
import { SplitFlowBar } from "@/components/SplitFlowBar";
import { CopyButton } from "@/components/CopyButton";

interface EditableSplit {
  label: string;
  recipient: string;
  percent: string; // e.g. "70"
}

const DEFAULT_PARTNER =
  STELLAR_CONFIG.demoPartnerAddress ||
  "GCI3FU7JD6RSLQIPN7QXKVE5CMPFN43VDTAFIG6GAEEN77KRFA3L5MZF";
const DEFAULT_TAX =
  STELLAR_CONFIG.demoTaxAddress ||
  "GDBOMRKSS6KFGHLQK4QBIUDTUTUCMA3A35MHRA5PZUWRHBGHYWBY2MKQ";

export default function CreateLinkPage() {
  const { wallet, connectQuickTestnet, getSigner, refreshBalance } = useWallet();

  const [title, setTitle] = useState("Product Design Retainer");
  const [mode, setMode] = useState<LinkMode>("ReusableLink");
  const [openAmount, setOpenAmount] = useState(false);
  const [amountInput, setAmountInput] = useState("25");
  const [expiryHours, setExpiryHours] = useState("0");
  const [splits, setSplits] = useState<EditableSplit[]>([
    {
      label: "Primary Merchant",
      recipient:
        STELLAR_CONFIG.demoAdminAddress ||
        "GCLXAEWTPJSJKHBW35FWTFPPLI4VDHNLAJX5VLYN7DOXB37VYK6AVOT6",
      percent: "70",
    },
    { label: "Partner / Collaborator", recipient: DEFAULT_PARTNER, percent: "20" },
    { label: "Tax Reserve Vault", recipient: DEFAULT_TAX, percent: "10" },
  ]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{
    muxedId: string;
    wAddress: string;
    txHash: string;
  } | null>(null);

  const parsedSplits: SplitRule[] = useMemo(
    () =>
      splits.map((s) => ({
        label: s.label.trim() || "Recipient",
        recipient: s.recipient.trim(),
        bps: Math.round((Number(s.percent) || 0) * 100),
      })),
    [splits]
  );

  const totalBps = parsedSplits.reduce((acc, s) => acc + s.bps, 0);
  const previewStroops = useMemo(() => {
    if (mode === "ReusableLink" && openAmount) return 0n;
    try {
      return displayToStroops(amountInput);
    } catch {
      return null;
    }
  }, [amountInput, mode, openAmount]);

  const previewWAddress = useMemo(() => {
    try {
      return encodeWAddress(STELLAR_CONFIG.contractId, "100099");
    } catch {
      return "";
    }
  }, []);

  function applyPreset(preset: "freelancer" | "agency" | "dao") {
    const primaryAddr =
      wallet?.publicKey ||
      STELLAR_CONFIG.demoAdminAddress ||
      "GCLXAEWTPJSJKHBW35FWTFPPLI4VDHNLAJX5VLYN7DOXB37VYK6AVOT6";

    if (preset === "freelancer") {
      setTitle("Freelance Milestone Invoice");
      setMode("SingleInvoice");
      setOpenAmount(false);
      setAmountInput("40");
      setSplits([
        { label: "Freelancer Net", recipient: primaryAddr, percent: "80" },
        { label: "Tax Reserve", recipient: DEFAULT_TAX, percent: "20" },
      ]);
    } else if (preset === "agency") {
      setTitle("Studio Retainer Payment");
      setMode("ReusableLink");
      setOpenAmount(false);
      setAmountInput("25");
      setSplits([
        { label: "Agency Treasury", recipient: primaryAddr, percent: "60" },
        { label: "Lead Designer", recipient: DEFAULT_PARTNER, percent: "25" },
        { label: "Tax Reserve", recipient: DEFAULT_TAX, percent: "15" },
      ]);
    } else {
      setTitle("Open-Source Grant Pool");
      setMode("ReusableLink");
      setOpenAmount(true);
      setAmountInput("0");
      setSplits([
        { label: "Core Maintainers", recipient: primaryAddr, percent: "50" },
        { label: "Contributors", recipient: DEFAULT_PARTNER, percent: "30" },
        { label: "Security Audit Fund", recipient: DEFAULT_TAX, percent: "20" },
      ]);
    }
  }

  function updateSplit(index: number, patch: Partial<EditableSplit>) {
    setSplits((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, ...patch } : row))
    );
  }

  function addSplitRow() {
    if (splits.length >= 8) return;
    setSplits((prev) => [
      ...prev,
      { label: `Recipient ${prev.length + 1}`, recipient: DEFAULT_PARTNER, percent: "0" },
    ]);
  }

  function removeSplitRow(index: number) {
    if (splits.length <= 1) return;
    setSplits((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!title.trim() || title.trim().length > 64) {
      setError("Title must be between 1 and 64 characters.");
      return;
    }
    if (totalBps !== 10000) {
      setError(`Split percentages must total exactly 100% (currently ${(totalBps / 100).toFixed(2)}%).`);
      return;
    }
    for (const s of parsedSplits) {
      if (s.bps <= 0) {
        setError(`Recipient "${s.label}" must have a percentage greater than 0%.`);
        return;
      }
      if (
        !StrKey.isValidEd25519PublicKey(s.recipient) &&
        !StrKey.isValidContract(s.recipient)
      ) {
        setError(`Invalid Stellar G... or C... address for "${s.label}".`);
        return;
      }
    }

    let amountStroops = 0n;
    if (!(mode === "ReusableLink" && openAmount)) {
      try {
        amountStroops = displayToStroops(amountInput);
        if (amountStroops <= 0n) throw new Error("Amount must be greater than 0.");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Invalid amount.");
        return;
      }
    }

    setSubmitting(true);
    try {
      let activeWallet = wallet;
      if (!activeWallet) {
        activeWallet = await connectQuickTestnet();
      }
      // Wait 1 tick for context if needed, use signer from fresh wallet
      const signer = wallet
        ? getSigner()
        : (await import("@/lib/stellar/wallet")).getWalletSigner(activeWallet);

      const hours = Number(expiryHours) || 0;
      const expiresAt =
        hours > 0 ? Math.floor(Date.now() / 1000) + Math.round(hours * 3600) : 0;

      const res = await createPaymentLinkOnChain({
        creator: activeWallet.publicKey,
        title: title.trim(),
        token: STELLAR_CONFIG.xlmSacId,
        amountStroops,
        mode,
        splits: parsedSplits,
        expiresAt,
        signTx: signer,
      });

      setCreated(res);
      refreshBalance();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create payment link."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <span className="text-xs font-mono font-semibold uppercase tracking-wider text-indigo-600">
            Zero-Deploy Payment Studio
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950 mt-1">
            Create a Memo-less W… Split Link
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Configure split rules once. OrbitPay mints a unique CAP-0084{" "}
            <code className="font-mono text-xs">W…</code> address on Stellar Testnet in a single transaction.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-500 mr-1">Presets:</span>
          <button
            type="button"
            onClick={() => applyPreset("freelancer")}
            className="text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 cursor-pointer"
          >
            Freelancer 80/20
          </button>
          <button
            type="button"
            onClick={() => applyPreset("agency")}
            className="text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 cursor-pointer"
          >
            Agency 60/25/15
          </button>
          <button
            type="button"
            onClick={() => applyPreset("dao")}
            className="text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 cursor-pointer"
          >
            DAO Open Tip 50/30/20
          </button>
        </div>
      </div>

      {created ? (
        <div className="card-elevated rounded-3xl p-6 sm:p-8 max-w-2xl mx-auto space-y-6 border-emerald-200">
          <div className="flex items-start gap-3">
            <div className="h-11 w-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <div className="text-xs font-mono font-semibold text-emerald-700 uppercase">
                Live on Stellar Testnet · Muxed ID #{created.muxedId}
              </div>
              <h2 className="text-xl font-bold text-slate-950 mt-0.5">
                {title} is ready to receive payments
              </h2>
            </div>
          </div>

          <div className="code-surface rounded-2xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono text-slate-400 uppercase">
                Generated CAP-0084 W… Address (Zero Memo)
              </span>
              <CopyButton value={created.wAddress} label="Copy W…" />
            </div>
            <div className="font-mono text-xs sm:text-sm text-emerald-300 break-all leading-relaxed">
              {created.wAddress}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-slate-500">
                Shareable Checkout URL
              </div>
              <div className="font-mono text-xs text-slate-900 truncate mt-0.5">
                {typeof window !== "undefined"
                  ? `${window.location.origin}/pay/${created.muxedId}`
                  : `/pay/${created.muxedId}`}
              </div>
            </div>
            <CopyButton
              value={
                typeof window !== "undefined"
                  ? `${window.location.origin}/pay/${created.muxedId}`
                  : `/pay/${created.muxedId}`
              }
              label="Copy Link"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href={`/pay/${created.muxedId}`}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-950 hover:bg-indigo-600 text-white px-5 py-2.5 text-sm font-semibold transition-colors"
            >
              Open Live Checkout
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href={explorerTxUrl(created.txHash)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-700"
            >
              Verify on Stellar Expert
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <button
              type="button"
              onClick={() => setCreated(null)}
              className="text-sm font-medium text-slate-500 hover:text-slate-900 ml-auto cursor-pointer"
            >
              Create Another
            </button>
          </div>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-7 items-start">
          {/* Left: Form Builder */}
          <form
            onSubmit={handlePublish}
            className="lg:col-span-7 card-elevated rounded-3xl p-6 sm:p-7 space-y-6"
          >
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Payment Title / Invoice Reference
                </label>
                <input
                  type="text"
                  maxLength={64}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Brand Design Invoice #104"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Link Mode
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100">
                    {(["ReusableLink", "SingleInvoice"] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          setMode(m);
                          if (m === "SingleInvoice") setOpenAmount(false);
                        }}
                        className={`py-2 px-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                          mode === m
                            ? "bg-white text-slate-950 shadow-xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        {m === "ReusableLink" ? "Reusable Link" : "Single Invoice"}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Expiry (Optional)
                  </label>
                  <select
                    value={expiryHours}
                    onChange={(e) => setExpiryHours(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                  >
                    <option value="0">Never expires</option>
                    <option value="24">24 hours</option>
                    <option value="72">3 days</option>
                    <option value="168">7 days</option>
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4 items-end">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-slate-700">
                      Amount (XLM · Native SAC)
                    </label>
                    {mode === "ReusableLink" && (
                      <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={openAmount}
                          onChange={(e) => setOpenAmount(e.target.checked)}
                          className="rounded border-slate-300 text-indigo-600"
                        />
                        Open amount
                      </label>
                    )}
                  </div>
                  <input
                    type="text"
                    disabled={mode === "ReusableLink" && openAmount}
                    value={mode === "ReusableLink" && openAmount ? "" : amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    placeholder={openAmount ? "Payer chooses amount" : "25.00"}
                    className="w-full rounded-xl border border-slate-200 bg-white disabled:bg-slate-50 disabled:text-slate-400 px-3.5 py-2.5 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                  />
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-2.5 text-xs text-slate-600">
                  <div className="font-semibold text-slate-800">
                    Token: Stellar XLM (SAC)
                  </div>
                  <div className="font-mono text-[11px] text-slate-400 truncate mt-0.5">
                    {STELLAR_CONFIG.xlmSacId}
                  </div>
                </div>
              </div>
            </div>

            {/* Split Rules Editor */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-slate-950">
                    Automatic Revenue Splits
                  </h2>
                  <p className="text-xs text-slate-500">
                    Up to 8 recipients. Must equal exactly 100%.
                  </p>
                </div>
                <span
                  className={`font-mono text-xs font-bold px-2.5 py-1 rounded-full tabular-nums ${
                    totalBps === 10000
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-rose-50 text-rose-700 border border-rose-200"
                  }`}
                >
                  Total: {(totalBps / 100).toFixed(2)}%
                </span>
              </div>

              <div className="space-y-2.5">
                {splits.map((row, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-12 gap-2 items-center p-2.5 rounded-2xl bg-slate-50/90 border border-slate-200/80"
                  >
                    <input
                      type="text"
                      maxLength={32}
                      value={row.label}
                      onChange={(e) => updateSplit(idx, { label: e.target.value })}
                      placeholder="Role label"
                      className="col-span-12 sm:col-span-3 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                    />
                    <input
                      type="text"
                      value={row.recipient}
                      onChange={(e) =>
                        updateSplit(idx, { recipient: e.target.value })
                      }
                      placeholder="G... or C... address"
                      className="col-span-9 sm:col-span-6 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono text-slate-800"
                    />
                    <div className="col-span-2 sm:col-span-2 relative">
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        max="100"
                        value={row.percent}
                        onChange={(e) =>
                          updateSplit(idx, { percent: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-200 bg-white pl-2 pr-5 py-1.5 text-xs font-mono text-right text-slate-900"
                      />
                      <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[11px] text-slate-400">
                        %
                      </span>
                    </div>
                    <div className="col-span-1 flex justify-end">
                      <button
                        type="button"
                        disabled={splits.length <= 1}
                        onClick={() => removeSplitRow(idx)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-30 cursor-pointer"
                        title="Remove recipient"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {splits.length < 8 && (
                <button
                  type="button"
                  onClick={addSplitRow}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Split Recipient
                </button>
              )}
            </div>

            {error && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs px-4 py-3">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || totalBps !== 10000}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 hover:bg-indigo-600 disabled:opacity-50 text-white py-3.5 px-5 text-sm font-semibold shadow-sm transition-colors cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              {submitting
                ? "Publishing on Stellar Testnet…"
                : wallet
                ? "Publish W… Payment Link On-Chain"
                : "Auto-Fund Demo Wallet & Publish Link"}
            </button>
          </form>

          {/* Right: Live Stripe-Grade Checkout Preview */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
            <div className="card-elevated rounded-3xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-semibold">
                  Live Checkout Preview
                </span>
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                  {mode === "ReusableLink" ? "Reusable Link" : "Single Invoice"}
                </span>
              </div>

              <div>
                <div className="text-lg font-bold text-slate-950">
                  {title || "Untitled Payment Link"}
                </div>
                <div className="mt-2 font-mono text-3xl font-extrabold text-slate-950 tabular-nums">
                  {mode === "ReusableLink" && openAmount
                    ? "Custom XLM"
                    : `${amountInput || "0"} XLM`}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <div className="text-xs font-semibold text-slate-700 mb-3">
                  Transparent On-Chain Split Routing
                </div>
                <SplitFlowBar
                  splits={parsedSplits}
                  amountStroops={
                    previewStroops && previewStroops > 0n ? previewStroops : null
                  }
                />
              </div>

              {previewWAddress && (
                <div className="code-surface rounded-2xl p-3.5 space-y-1.5">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                    CAP-0084 Address Format Preview
                  </div>
                  <div className="font-mono text-[11px] text-emerald-300 break-all">
                    {previewWAddress}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Exact muxed ID is assigned sequentially on-chain upon publish.
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
