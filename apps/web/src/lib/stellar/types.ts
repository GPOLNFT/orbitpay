export type LinkMode = "SingleInvoice" | "ReusableLink";
export type LinkStatus = "Active" | "Paid" | "Cancelled";
export type PaymentRail = "AtomicCheckout" | "DirectMuxed";

export interface SplitRule {
  recipient: string;
  bps: number;
  label: string;
}

export interface PayoutEntry {
  recipient: string;
  amount: string; // stroops string
}

export interface PaymentLink {
  muxedId: string; // u64 decimal string
  wAddress: string; // CAP-0084 W... address
  creator: string;
  title: string;
  token: string;
  amount: string; // stroops string ("0" = open amount)
  mode: LinkMode;
  status: LinkStatus;
  splits: SplitRule[];
  createdAt: number;
  expiresAt: number;
  paidCount: number;
  totalCollected: string; // stroops string
}

export interface Receipt {
  receiptId: string;
  muxedId: string;
  wAddress: string;
  payer: string | null;
  token: string;
  totalAmount: string; // stroops string
  payouts: PayoutEntry[];
  rail: PaymentRail;
  timestamp: number;
  externalTxHash: string | null;
}

export interface ProtocolStats {
  totalLinks: number;
  totalReceipts: number;
  totalDirectSettlements: number;
  nextMuxedId: string;
}

export interface DetectedMuxedDeposit {
  txHash: string;
  ledger: number;
  ledgerClosedAt: string;
  token: string;
  from: string | null;
  toContract: string;
  muxedId: string;
  amount: string; // stroops string
  settled: boolean;
  refunded?: boolean;
}
