"use client";

import { Keypair } from "@stellar/stellar-sdk";
import {
  isConnected,
  requestAccess,
  signTransaction,
} from "@stellar/freighter-api";
import { STELLAR_CONFIG } from "./config";
import { createKeypairSigner, type SignTransactionFn } from "./contract";

export type WalletKind = "freighter" | "quick-testnet";

export interface ConnectedWallet {
  kind: WalletKind;
  publicKey: string;
  label: string;
}

const QUICK_WALLET_STORAGE_KEY = "orbitpay_quick_testnet_secret_v1";

export function getSavedQuickWallet(): {
  publicKey: string;
  secretKey: string;
} | null {
  if (typeof window === "undefined") return null;
  const secret = window.localStorage.getItem(QUICK_WALLET_STORAGE_KEY);
  if (!secret) return null;
  try {
    const kp = Keypair.fromSecret(secret);
    return { publicKey: kp.publicKey(), secretKey: secret };
  } catch {
    window.localStorage.removeItem(QUICK_WALLET_STORAGE_KEY);
    return null;
  }
}

export async function createAndFundQuickWallet(): Promise<{
  publicKey: string;
  secretKey: string;
}> {
  const existing = getSavedQuickWallet();
  if (existing) {
    // Ensure funded (idempotent on friendbot)
    await fetch("/api/friendbot", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ publicKey: existing.publicKey }),
    });
    return existing;
  }

  const kp = Keypair.random();
  const resp = await fetch("/api/friendbot", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ publicKey: kp.publicKey() }),
  });
  if (!resp.ok) {
    const data = await resp.json().catch(() => ({}));
    throw new Error(data.error || "Failed to fund Testnet demo wallet.");
  }

  window.localStorage.setItem(QUICK_WALLET_STORAGE_KEY, kp.secret());
  return { publicKey: kp.publicKey(), secretKey: kp.secret() };
}

export function clearQuickWallet(): void {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(QUICK_WALLET_STORAGE_KEY);
  }
}

export async function connectFreighterWallet(): Promise<ConnectedWallet> {
  const conn = await isConnected();
  if (!conn.isConnected) {
    throw new Error(
      "Freighter / Varial wallet extension not detected. Install Freighter or use Instant Testnet Wallet."
    );
  }
  const access = await requestAccess();
  if (access.error || !access.address) {
    throw new Error(
      access.error
        ? String(access.error)
        : "Wallet connection was cancelled."
    );
  }
  return {
    kind: "freighter",
    publicKey: access.address,
    label: "Freighter / Varial",
  };
}

export function getWalletSigner(wallet: ConnectedWallet): SignTransactionFn {
  if (wallet.kind === "quick-testnet") {
    const saved = getSavedQuickWallet();
    if (!saved || saved.publicKey !== wallet.publicKey) {
      throw new Error("Quick Testnet wallet session expired. Please reconnect.");
    }
    return createKeypairSigner(saved.secretKey);
  }

  return async (xdrString: string) => {
    const signed = await signTransaction(xdrString, {
      networkPassphrase: STELLAR_CONFIG.networkPassphrase,
      address: wallet.publicKey,
    });
    if (signed.error || !signed.signedTxXdr) {
      throw new Error(
        signed.error ? String(signed.error) : "Transaction signature cancelled."
      );
    }
    return signed.signedTxXdr;
  };
}
