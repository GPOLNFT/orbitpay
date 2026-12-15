"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { STELLAR_CONFIG } from "@/lib/stellar/config";
import {
  clearQuickWallet,
  connectFreighterWallet,
  createAndFundQuickWallet,
  getSavedQuickWallet,
  getWalletSigner,
  type ConnectedWallet,
} from "@/lib/stellar/wallet";
import type { SignTransactionFn } from "@/lib/stellar/contract";

interface WalletContextValue {
  wallet: ConnectedWallet | null;
  balanceXlm: string | null;
  connecting: boolean;
  error: string | null;
  connectFreighter: () => Promise<void>;
  connectQuickTestnet: () => Promise<ConnectedWallet>;
  disconnect: () => void;
  refreshBalance: () => Promise<void>;
  getSigner: () => SignTransactionFn;
  clearError: () => void;
}

const WalletContext = createContext<WalletContextValue | null>(null);

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [wallet, setWallet] = useState<ConnectedWallet | null>(null);
  const [balanceXlm, setBalanceXlm] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchBalanceFor = useCallback(async (publicKey: string) => {
    try {
      const res = await fetch(
        `${STELLAR_CONFIG.horizonUrl}/accounts/${publicKey}`,
        { cache: "no-store" }
      );
      if (!res.ok) {
        setBalanceXlm("0");
        return;
      }
      const data = await res.json();
      const nativeBal = (
        data.balances as Array<{ asset_type: string; balance: string }>
      )?.find((b) => b.asset_type === "native");
      if (nativeBal) {
        setBalanceXlm(
          Number(nativeBal.balance).toLocaleString("en-US", {
            maximumFractionDigits: 2,
          })
        );
      } else {
        setBalanceXlm("0");
      }
    } catch {
      setBalanceXlm(null);
    }
  }, []);

  useEffect(() => {
    const saved = getSavedQuickWallet();
    if (saved) {
      const w: ConnectedWallet = {
        kind: "quick-testnet",
        publicKey: saved.publicKey,
        label: "Instant Testnet Wallet",
      };
      setWallet(w);
      fetchBalanceFor(saved.publicKey);
    }
  }, [fetchBalanceFor]);

  const refreshBalance = useCallback(async () => {
    if (wallet?.publicKey) {
      await fetchBalanceFor(wallet.publicKey);
    }
  }, [wallet, fetchBalanceFor]);

  const connectFreighter = useCallback(async () => {
    setConnecting(true);
    setError(null);
    try {
      const connected = await connectFreighterWallet();
      setWallet(connected);
      await fetchBalanceFor(connected.publicKey);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to connect Freighter."
      );
    } finally {
      setConnecting(false);
    }
  }, [fetchBalanceFor]);

  const connectQuickTestnet = useCallback(async () => {
    setConnecting(true);
    setError(null);
    try {
      const quick = await createAndFundQuickWallet();
      const connected: ConnectedWallet = {
        kind: "quick-testnet",
        publicKey: quick.publicKey,
        label: "Instant Testnet Wallet",
      };
      setWallet(connected);
      await fetchBalanceFor(quick.publicKey);
      return connected;
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Failed to create Testnet wallet.";
      setError(msg);
      throw err;
    } finally {
      setConnecting(false);
    }
  }, [fetchBalanceFor]);

  const disconnect = useCallback(() => {
    if (wallet?.kind === "quick-testnet") {
      clearQuickWallet();
    }
    setWallet(null);
    setBalanceXlm(null);
    setError(null);
  }, [wallet]);

  const getSigner = useCallback(() => {
    if (!wallet) {
      throw new Error("Connect a wallet or Instant Testnet Wallet first.");
    }
    return getWalletSigner(wallet);
  }, [wallet]);

  const clearError = useCallback(() => setError(null), []);

  return (
    <WalletContext.Provider
      value={{
        wallet,
        balanceXlm,
        connecting,
        error,
        connectFreighter,
        connectQuickTestnet,
        disconnect,
        refreshBalance,
        getSigner,
        clearError,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWallet must be used inside WalletProvider");
  return ctx;
}
