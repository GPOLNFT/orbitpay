"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyButton({
  value,
  label = "Copy",
  className = "",
}: {
  value: string;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`inline-flex items-center gap-1.5 text-sm font-semibold px-3.5 py-2 rounded-xl border transition-colors cursor-pointer ${
        copied
          ? "border-emerald-300 bg-emerald-50 text-emerald-700"
          : "border-stone-300 bg-[#FAF9F5] hover:bg-[#EFECE4] text-slate-800"
      } ${className}`}
    >
      {copied ? (
        <>
          <Check className="h-4 w-4 text-emerald-600" />
          Copied
        </>
      ) : (
        <>
          <Copy className="h-4 w-4 text-slate-500" />
          {label}
        </>
      )}
    </button>
  );
}
