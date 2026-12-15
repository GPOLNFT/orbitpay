"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { StrKey } from "@stellar/stellar-sdk";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  STELLAR_CONFIG,
  displayToStroops,
  explorerTxUrl,
} from "@/lib/stellar/config";
import { createPaymentLinkOnChain } from "@/lib/stellar/contract";
import type { LinkMode, SplitRule } from "@/lib/stellar/types";
import { useWallet } from "@/components/WalletProvider";
import { SplitFlowBar } from "@/components/SplitFlowBar";
import { CopyButton } from "@/components/CopyButton";

interface EditableSplit {
  label: string;
  recipient: string;
  percent: string;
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
      label: "Primary Studio",
      recipient:
        STELLAR_CONFIG.demoAdminAddress ||
        "GCLXAEWTPJSJKHBW35FWTFPPLI4VDHNLAJX5VLYN7DOXB37VYK6AVOT6",
      percent: "70",
    },
    { label: "Designer", recipient: DEFAULT_PARTNER, percent: "20" },
    { label: "Tax Reserve", recipient: DEFAULT_TAX, percent: "10" },
  ]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showTech, setShowTech] = useState(false);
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
        { label: "Take-Home Pay", recipient: primaryAddr, percent: "80" },
        { label: "Tax Savings", recipient: DEFAULT_TAX, percent: "20" },
      ]);
    } else if (preset === "agency") {
      setTitle("Studio Retainer Payment");
      setMode("ReusableLink");
      setOpenAmount(false);
      setAmountInput("25");
      setSplits([
        { label: "Agency Account", recipient: primaryAddr, percent: "60" },
        { label: "Lead Designer", recipient: DEFAULT_PARTNER, percent: "25" },
        { label: "Tax Reserve", recipient: DEFAULT_TAX, percent: "15" },
      ]);
    } else {
      setTitle("Community Support Jar");
      setMode("ReusableLink");
      setOpenAmount(true);
      setAmountInput("0");
      setSplits([
        { label: "Core Team", recipient: primaryAddr, percent: "50" },
        { label: "Contributors", recipient: DEFAULT_PARTNER, percent: "30" },
        { label: "Community Fund", recipient: DEFAULT_TAX, percent: "20" },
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
      { label: `Person ${prev.length + 1}`, recipient: DEFAULT_PARTNER, percent: "0" },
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
      setError("Please enter a title between 1 and 64 characters.");
      return;
    }
    if (totalBps !== 10000) {
      setError(`Split must equal 100% (currently ${(totalBps / 100).toFixed(0)}%).`);
      return;
    }
    for (const s of parsedSplits) {
      if (s.bps <= 0) {
        setError(`"${s.label}" must receive more than 0%.`);
        return;
      }
      if (
        !StrKey.isValidEd25519PublicKey(s.recipient) &&
        !StrKey.isValidContract(s.recipient)
      ) {
        setError(`Invalid Stellar wallet address for "${s.label}".`);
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
        err instanceof Error ? err.message : "Could not publish payment link."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-6 sm:px-8 py-12 text-left">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-10">
        <div className="space-y-1.5">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.025em] text-slate-950">
            Create a payment link
          </h1>
          <p className="text-base text-slate-600">
            Set the amount and revenue split percentages — no memos ever required.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => applyPreset("freelancer")}
            className="text-sm font-semibold px-4 py-2 rounded-full border border-slate-300 bg-white hover:border-slate-950 text-slate-800 transition-colors cursor-pointer"
          >
            Freelancer 80/20
          </button>
          <button
            type="button"
            onClick={() => applyPreset("agency")}
            className="text-sm font-semibold px-4 py-2 rounded-full border border-slate-300 bg-white hover:border-slate-950 text-slate-800 transition-colors cursor-pointer"
          >
            Agency 60/25/15
          </button>
          <button
            type="button"
            onClick={() => applyPreset("dao")}
            className="text-sm font-semibold px-4 py-2 rounded-full border border-slate-300 bg-white hover:border-slate-950 text-slate-800 transition-colors cursor-pointer"
          >
            Team Tip Jar
          </button>
        </div>
      </div>

      {created ? (
        <div className="card-elevated rounded-[28px] p-8 max-w-2xl space-y-6 border-emerald-200 text-left">
          <div className="flex items-start gap-4">
            <div className="h-12 w-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <div className="text-sm font-bold uppercase tracking-wider text-emerald-700">
                Payment Link Live
              </div>
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-950 mt-0.5">
                {title}
              </h2>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-sm font-medium text-slate-600">
                Shareable Checkout URL
              </div>
              <div className="font-mono text-sm font-bold text-slate-950 truncate mt-1">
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

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={`/pay/${created.muxedId}`}
              className="inline-flex items-center gap-2 rounded-full bg-slate-950 hover:bg-indigo-600 text-white px-6 py-3 text-[15px] font-bold transition-colors"
            >
              Open Checkout
              <ArrowRight className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={() => setCreated(null)}
              className="text-[15px] font-semibold text-slate-600 hover:text-slate-950 px-4 py-2 cursor-pointer"
            >
              Create Another
            </button>
          </div>

          <div className="pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setShowTech((v) => !v)}
              className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-950 cursor-pointer"
            >
              <ChevronDown
                className={`h-4 w-4 transition-transform ${
                  showTech ? "rotate-180" : ""
                }`}
              />
              Technical details (W… & TX)
            </button>

            {showTech && (
              <div className="mt-3 code-surface rounded-2xl p-4 space-y-2.5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">CAP-0084 #{created.muxedId}</span>
                  <CopyButton value={created.wAddress} label="Copy W…" />
                </div>
                <div className="font-mono text-xs text-emerald-300 break-all">
                  {created.wAddress}
                </div>
                <div className="pt-2 border-t border-slate-800 flex justify-end">
                  <a
                    href={explorerTxUrl(created.txHash)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-indigo-300 hover:underline text-sm"
                  >
                    Stellar Expert <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Form */}
          <form
            onSubmit={handlePublish}
            className="lg:col-span-7 card-elevated rounded-[26px] p-7 sm:p-8 space-y-6"
          >
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-bold text-slate-800 mb-2">
                  Payment Title
                </label>
                <input
                  type="text"
                  maxLength={64}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Website Design Invoice #42"
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-[15px] font-medium text-slate-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-slate-800 mb-2">
                    Link Type
                  </label>
                  <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-slate-100 border border-slate-200">
                    {(["ReusableLink", "SingleInvoice"] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          setMode(m);
                          if (m === "SingleInvoice") setOpenAmount(false);
                        }}
                        className={`py-2.5 px-3 rounded-full text-sm font-bold transition-all cursor-pointer ${
                          mode === m
                            ? "bg-white text-slate-950 shadow-xs"
                            : "text-slate-600 hover:text-slate-950"
                        }`}
                      >
                        {m === "ReusableLink" ? "Reusable" : "One-Time"}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-800 mb-2">
                    Expiration
                  </label>
                  <select
                    value={expiryHours}
                    onChange={(e) => setExpiryHours(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-[15px] font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
                  >
                    <option value="0">Never expires</option>
                    <option value="24">24 hours</option>
                    <option value="72">3 days</option>
                    <option value="168">7 days</option>
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-bold text-slate-800">
                    Amount (XLM)
                  </label>
                  {mode === "ReusableLink" && (
                    <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={openAmount}
                        onChange={(e) => setOpenAmount(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 text-indigo-600"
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
                  placeholder={openAmount ? "Payer chooses amount" : "25"}
                  className="w-full rounded-xl border border-slate-300 bg-white disabled:bg-slate-100 disabled:text-slate-400 px-4 py-3 text-base font-mono font-bold text-slate-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
                />
              </div>
            </div>

            {/* Split Rules */}
            <div className="pt-5 border-t border-slate-200 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-950">
                  Revenue Split
                </h2>
                <span
                  className={`font-mono text-sm font-bold px-3.5 py-1 rounded-full tabular-nums ${
                    totalBps === 10000
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-rose-50 text-rose-700"
                  }`}
                >
                  {(totalBps / 100).toFixed(0)}% / 100%
                </span>
              </div>

              <div className="space-y-3">
                {splits.map((row, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-12 gap-2.5 items-center p-3 rounded-2xl bg-slate-50 border border-slate-200"
                  >
                    <input
                      type="text"
                      maxLength={32}
                      value={row.label}
                      onChange={(e) => updateSplit(idx, { label: e.target.value })}
                      placeholder="Label"
                      className="col-span-12 sm:col-span-3 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-950"
                    />
                    <input
                      type="text"
                      value={row.recipient}
                      onChange={(e) =>
                        updateSplit(idx, { recipient: e.target.value })
                      }
                      placeholder="Stellar address (G...)"
                      className="col-span-9 sm:col-span-6 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-[13px] font-mono text-slate-800"
                    />
                    <div className="col-span-2 sm:col-span-2 relative">
                      <input
                        type="number"
                        step="1"
                        min="1"
                        max="100"
                        value={row.percent}
                        onChange={(e) =>
                          updateSplit(idx, { percent: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-300 bg-white pl-2 pr-6 py-2.5 text-sm font-mono font-bold text-right text-slate-950"
                      />
                      <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500">
                        %
                      </span>
                    </div>
                    <div className="col-span-1 flex justify-end">
                      <button
                        type="button"
                        disabled={splits.length <= 1}
                        onClick={() => removeSplitRow(idx)}
                        className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-30 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {splits.length < 8 && (
                <button
                  type="button"
                  onClick={addSplitRow}
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  Add Recipient
                </button>
              )}
            </div>

            {error && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm px-4 py-3">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || totalBps !== 10000}
              className="w-full inline-flex items-center justify-center gap-2.5 rounded-full bg-slate-950 hover:bg-indigo-600 disabled:opacity-50 text-white py-4 px-6 text-[15px] font-bold shadow-[0_12px_28px_-8px_rgba(15,23,42,0.45)] transition-all cursor-pointer"
            >
              <Sparkles className="h-4 w-4 text-emerald-300" />
              {submitting
                ? "Publishing…"
                : wallet
                ? "Create Payment Link"
                : "Create Link (Free Demo Wallet)"}
            </button>
          </form>

          {/* Live Checkout Preview */}
          <div className="lg:col-span-5 lg:sticky lg:top-28">
            <div className="card-elevated rounded-[26px] overflow-hidden text-left">
              <div className="obsidian-hero text-white p-7 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-mono uppercase tracking-wider text-emerald-400 font-semibold">
                    Live Preview
                  </span>
                  <span className="text-[13px] font-semibold px-3 py-0.5 rounded-full bg-white/12 text-slate-100">
                    {mode === "ReusableLink" ? "Reusable" : "One-Time"}
                  </span>
                </div>
                <div className="text-2xl font-bold tracking-tight">
                  {title || "Untitled Payment"}
                </div>
                <div className="font-mono text-3xl font-bold tabular-nums">
                  {mode === "ReusableLink" && openAmount
                    ? "Any Amount"
                    : `${amountInput || "0"} XLM`}
                </div>
              </div>

              <div className="p-7 space-y-5 bg-white">
                <SplitFlowBar
                  splits={parsedSplits}
                  amountStroops={
                    previewStroops && previewStroops > 0n ? previewStroops : null
                  }
                />

                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 flex items-center gap-3 text-sm text-slate-700 font-medium">
                  <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0" />
                  <span>Unique memo-less link · splits instantly</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
