export const STELLAR_CONFIG = {
  network: process.env.NEXT_PUBLIC_STELLAR_NETWORK || "TESTNET",
  networkPassphrase: "Test SDF Network ; September 2015",
  rpcUrl:
    process.env.NEXT_PUBLIC_STELLAR_RPC_URL ||
    "https://soroban-testnet.stellar.org",
  horizonUrl:
    process.env.NEXT_PUBLIC_STELLAR_HORIZON_URL ||
    "https://horizon-testnet.stellar.org",
  contractId:
    process.env.NEXT_PUBLIC_ORBITPAY_CONTRACT_ID || "",
  xlmSacId:
    process.env.NEXT_PUBLIC_XLM_SAC_ID ||
    "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC",
  demoAdminAddress: process.env.NEXT_PUBLIC_DEMO_ADMIN_ADDRESS || "",
  demoPartnerAddress: process.env.NEXT_PUBLIC_DEMO_PARTNER_ADDRESS || "",
  demoTaxAddress: process.env.NEXT_PUBLIC_DEMO_TAX_ADDRESS || "",
  explorerBase: "https://stellar.expert/explorer/testnet",
} as const;

export const SUPPORTED_TOKENS = [
  {
    symbol: "XLM",
    name: "Stellar Lumens (Native SAC)",
    contractId: STELLAR_CONFIG.xlmSacId,
    decimals: 7,
  },
] as const;

export function getTokenMeta(tokenAddress: string) {
  const found = SUPPORTED_TOKENS.find((t) => t.contractId === tokenAddress);
  if (found) return found;
  return {
    symbol: "TOKEN",
    name: "Stellar Asset Contract",
    contractId: tokenAddress,
    decimals: 7,
  };
}

export function stroopsToDisplay(stroops: string | bigint | number, decimals = 7): string {
  const val = BigInt(stroops);
  const negative = val < 0n;
  const abs = negative ? -val : val;
  const divisor = 10n ** BigInt(decimals);
  const whole = abs / divisor;
  const frac = abs % divisor;
  const fracStr = frac.toString().padStart(decimals, "0").replace(/0+$/, "");
  const formattedWhole = whole.toLocaleString("en-US");
  const prefix = negative ? "-" : "";
  return fracStr.length > 0 ? `${prefix}${formattedWhole}.${fracStr}` : `${prefix}${formattedWhole}`;
}

export function displayToStroops(amountStr: string, decimals = 7): bigint {
  const cleaned = amountStr.trim();
  if (!cleaned || !/^\d+(\.\d+)?$/.test(cleaned)) {
    throw new Error("Enter a valid positive amount.");
  }
  const [wholePart, fracPart = ""] = cleaned.split(".");
  if (fracPart.length > decimals) {
    throw new Error(`Maximum ${decimals} decimal places supported.`);
  }
  const paddedFrac = fracPart.padEnd(decimals, "0");
  return BigInt(wholePart) * 10n ** BigInt(decimals) + BigInt(paddedFrac || "0");
}

export function truncateAddress(addr: string, start = 6, end = 6): string {
  if (!addr || addr.length <= start + end + 3) return addr;
  return `${addr.slice(0, start)}…${addr.slice(-end)}`;
}

export function explorerTxUrl(txHash: string): string {
  return `${STELLAR_CONFIG.explorerBase}/tx/${txHash}`;
}

export function explorerContractUrl(contractId: string): string {
  return `${STELLAR_CONFIG.explorerBase}/contract/${contractId}`;
}

export function explorerAccountUrl(address: string): string {
  return `${STELLAR_CONFIG.explorerBase}/account/${address}`;
}
