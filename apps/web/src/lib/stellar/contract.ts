import {
  Address,
  Contract,
  Keypair,
  TransactionBuilder,
  nativeToScVal,
  rpc,
  scValToNative,
  xdr,
} from "@stellar/stellar-sdk";
import { STELLAR_CONFIG } from "./config";
import { encodeWAddress, wAddressToScVal } from "./muxed";
import type {
  LinkMode,
  LinkStatus,
  PaymentLink,
  PaymentRail,
  PayoutEntry,
  ProtocolStats,
  Receipt,
  SplitRule,
} from "./types";

const DUMMY_SOURCE =
  "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF";

export function getRpcServer(): rpc.Server {
  return new rpc.Server(STELLAR_CONFIG.rpcUrl, { allowHttp: false });
}

function getContractId(): string {
  const id = STELLAR_CONFIG.contractId;
  if (!id) {
    throw new Error("NEXT_PUBLIC_ORBITPAY_CONTRACT_ID is not configured.");
  }
  return id;
}

function decodeLinkMode(val: unknown): LinkMode {
  if (val === 1 || val === "ReusableLink") return "ReusableLink";
  return "SingleInvoice";
}

function decodeLinkStatus(val: unknown): LinkStatus {
  if (val === 1 || val === "Paid") return "Paid";
  if (val === 2 || val === "Cancelled") return "Cancelled";
  return "Active";
}

function decodeRail(val: unknown): PaymentRail {
  if (val === 1 || val === "DirectMuxed") return "DirectMuxed";
  return "AtomicCheckout";
}

function bytesToHex(val: unknown): string | null {
  if (!val) return null;
  if (typeof val === "string") return val;
  if (val instanceof Uint8Array || Buffer.isBuffer(val)) {
    return Array.from(val)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  return null;
}

function parsePaymentLink(raw: Record<string, unknown>, contractId: string): PaymentLink {
  const muxedId = BigInt(raw.muxed_id as bigint | number | string).toString();
  const splitsRaw = (raw.splits as Array<Record<string, unknown>>) || [];
  const splits: SplitRule[] = splitsRaw.map((s) => ({
    recipient: String(s.recipient),
    bps: Number(s.bps),
    label: String(s.label),
  }));

  return {
    muxedId,
    wAddress: encodeWAddress(contractId, muxedId),
    creator: String(raw.creator),
    title: String(raw.title),
    token: String(raw.token),
    amount: BigInt(raw.amount as bigint | number | string).toString(),
    mode: decodeLinkMode(raw.mode),
    status: decodeLinkStatus(raw.status),
    splits,
    createdAt: Number(raw.created_at || 0),
    expiresAt: Number(raw.expires_at || 0),
    paidCount: Number(raw.paid_count || 0),
    totalCollected: BigInt(
      (raw.total_collected as bigint | number | string) || 0
    ).toString(),
  };
}

function parseReceipt(raw: Record<string, unknown>, contractId: string): Receipt {
  const muxedId = BigInt(raw.muxed_id as bigint | number | string).toString();
  const payoutsRaw = (raw.payouts as Array<Record<string, unknown>>) || [];
  const payouts: PayoutEntry[] = payoutsRaw.map((p) => ({
    recipient: String(p.recipient),
    amount: BigInt(p.amount as bigint | number | string).toString(),
  }));

  return {
    receiptId: BigInt(raw.receipt_id as bigint | number | string).toString(),
    muxedId,
    wAddress: encodeWAddress(contractId, muxedId),
    payer: raw.payer ? String(raw.payer) : null,
    token: String(raw.token),
    totalAmount: BigInt(raw.total_amount as bigint | number | string).toString(),
    payouts,
    rail: decodeRail(raw.rail),
    timestamp: Number(raw.timestamp || 0),
    externalTxHash: bytesToHex(raw.external_tx_hash),
  };
}

async function simulateRead<T>(
  method: string,
  args: xdr.ScVal[] = []
): Promise<T> {
  const server = getRpcServer();
  const contract = new Contract(getContractId());
  const sourceAccount = new (await import("@stellar/stellar-sdk")).Account(
    DUMMY_SOURCE,
    "0"
  );
  const tx = new TransactionBuilder(sourceAccount, {
    fee: "100",
    networkPassphrase: STELLAR_CONFIG.networkPassphrase,
  })
    .addOperation(contract.call(method, ...args))
    .setTimeout(30)
    .build();

  const sim = await server.simulateTransaction(tx);
  if (rpc.Api.isSimulationError(sim)) {
    throw new Error(sim.error || `Simulation error in ${method}`);
  }
  if (!sim.result?.retval) {
    throw new Error(`No return value from ${method}`);
  }
  return scValToNative(sim.result.retval) as T;
}

export async function fetchProtocolStats(): Promise<ProtocolStats> {
  const raw = await simulateRead<Record<string, unknown>>("get_stats");
  return {
    totalLinks: Number(raw.total_links || 0),
    totalReceipts: Number(raw.total_receipts || 0),
    totalDirectSettlements: Number(raw.total_direct_settlements || 0),
    nextMuxedId: BigInt(
      (raw.next_muxed_id as bigint | number | string) || 100001
    ).toString(),
  };
}

export async function fetchPaymentLink(
  muxedId: string
): Promise<PaymentLink | null> {
  try {
    const raw = await simulateRead<Record<string, unknown>>("get_link", [
      nativeToScVal(BigInt(muxedId), { type: "u64" }),
    ]);
    return parsePaymentLink(raw, getContractId());
  } catch {
    return null;
  }
}

export async function fetchReceipt(receiptId: string): Promise<Receipt | null> {
  try {
    const raw = await simulateRead<Record<string, unknown>>("get_receipt", [
      nativeToScVal(BigInt(receiptId), { type: "u64" }),
    ]);
    return parseReceipt(raw, getContractId());
  } catch {
    return null;
  }
}

export async function fetchLinkReceipts(muxedId: string): Promise<Receipt[]> {
  const ids = await simulateRead<Array<bigint | number | string>>(
    "get_link_receipts",
    [nativeToScVal(BigInt(muxedId), { type: "u64" })]
  );
  const receipts = await Promise.all(
    ids.map((id) => fetchReceipt(BigInt(id).toString()))
  );
  return receipts
    .filter((r): r is Receipt => r !== null)
    .sort((a, b) => Number(b.receiptId) - Number(a.receiptId));
}

export async function fetchRecentLinks(limit = 20): Promise<PaymentLink[]> {
  const contractId = getContractId();
  const rawList = await simulateRead<Array<Record<string, unknown>>>(
    "get_recent_links",
    [nativeToScVal(limit, { type: "u32" })]
  );
  return rawList.map((r) => parsePaymentLink(r, contractId));
}

export async function fetchRecentReceipts(limit = 20): Promise<Receipt[]> {
  const contractId = getContractId();
  const rawList = await simulateRead<Array<Record<string, unknown>>>(
    "get_recent_receipts",
    [nativeToScVal(limit, { type: "u32" })]
  );
  return rawList.map((r) => parseReceipt(r, contractId));
}

export async function checkTxSettled(txHashHex: string): Promise<boolean> {
  const cleanHex = txHashHex.replace(/^0x/i, "");
  const bytes = Buffer.from(cleanHex, "hex");
  return simulateRead<boolean>("is_tx_settled", [
    nativeToScVal(bytes, { type: "bytes" }),
  ]);
}

export type SignTransactionFn = (xdrString: string) => Promise<string>;

async function submitAndWait(
  sourcePublicKey: string,
  operation: xdr.Operation,
  signTx: SignTransactionFn
): Promise<{ txHash: string; returnValue: unknown }> {
  const server = getRpcServer();
  const account = await server.getAccount(sourcePublicKey);

  const built = new TransactionBuilder(account, {
    fee: "100000",
    networkPassphrase: STELLAR_CONFIG.networkPassphrase,
  })
    .addOperation(operation)
    .setTimeout(60)
    .build();

  const prepared = await server.prepareTransaction(built);
  const signedXdr = await signTx(prepared.toXDR());
  const signedTx = TransactionBuilder.fromXDR(
    signedXdr,
    STELLAR_CONFIG.networkPassphrase
  );

  const sendResp = await server.sendTransaction(signedTx);
  if (sendResp.status === "ERROR") {
    throw new Error(
      `Transaction rejected by RPC: ${JSON.stringify(sendResp.errorResult || sendResp)}`
    );
  }

  const txHash = sendResp.hash;
  for (let i = 0; i < 30; i++) {
    const statusResp = await server.getTransaction(txHash);
    if (statusResp.status === "SUCCESS") {
      let returnValue: unknown = null;
      if (statusResp.returnValue) {
        returnValue = scValToNative(statusResp.returnValue);
      }
      return { txHash, returnValue };
    }
    if (statusResp.status === "FAILED") {
      throw new Error(`Transaction ${txHash} failed on-chain.`);
    }
    await new Promise((r) => setTimeout(r, 1500));
  }

  throw new Error(`Timed out waiting for transaction ${txHash}.`);
}

export async function createPaymentLinkOnChain(params: {
  creator: string;
  title: string;
  token: string;
  amountStroops: bigint;
  mode: LinkMode;
  splits: SplitRule[];
  expiresAt: number;
  signTx: SignTransactionFn;
}): Promise<{ txHash: string; muxedId: string; wAddress: string }> {
  const contractId = getContractId();
  const contract = new Contract(contractId);

  const splitsScVal = xdr.ScVal.scvVec(
    params.splits.map((s) =>
      xdr.ScVal.scvMap([
        new xdr.ScMapEntry({
          key: xdr.ScVal.scvSymbol("bps"),
          val: nativeToScVal(s.bps, { type: "u32" }),
        }),
        new xdr.ScMapEntry({
          key: xdr.ScVal.scvSymbol("label"),
          val: nativeToScVal(s.label, { type: "string" }),
        }),
        new xdr.ScMapEntry({
          key: xdr.ScVal.scvSymbol("recipient"),
          val: new Address(s.recipient).toScVal(),
        }),
      ])
    )
  );

  const op = contract.call(
    "create_link",
    new Address(params.creator).toScVal(),
    nativeToScVal(params.title, { type: "string" }),
    new Address(params.token).toScVal(),
    nativeToScVal(params.amountStroops, { type: "i128" }),
    nativeToScVal(params.mode === "ReusableLink" ? 1 : 0, { type: "u32" }),
    splitsScVal,
    nativeToScVal(BigInt(params.expiresAt), { type: "u64" })
  );

  const { txHash, returnValue } = await submitAndWait(
    params.creator,
    op,
    params.signTx
  );
  const muxedId = BigInt(returnValue as bigint | number | string).toString();
  return {
    txHash,
    muxedId,
    wAddress: encodeWAddress(contractId, muxedId),
  };
}

export async function payMuxedOnChain(params: {
  payer: string;
  wAddress: string;
  amountStroops: bigint;
  signTx: SignTransactionFn;
}): Promise<{ txHash: string; receiptId: string }> {
  const contract = new Contract(getContractId());
  const op = contract.call(
    "pay_muxed",
    new Address(params.payer).toScVal(),
    wAddressToScVal(params.wAddress),
    nativeToScVal(params.amountStroops, { type: "i128" })
  );

  const { txHash, returnValue } = await submitAndWait(
    params.payer,
    op,
    params.signTx
  );
  return {
    txHash,
    receiptId: BigInt(returnValue as bigint | number | string).toString(),
  };
}

/**
 * Rail B helper: Executes a raw Stellar Asset Contract `transfer(from, W..., amount)`
 * directly to the CAP-0084 `W...` address — NO MEMO, NO OrbitPay contract invocation!
 */
export async function sendDirectTransferToWOnChain(params: {
  payer: string;
  tokenContractId: string;
  wAddress: string;
  amountStroops: bigint;
  signTx: SignTransactionFn;
}): Promise<{ txHash: string }> {
  const sacContract = new Contract(params.tokenContractId);
  const op = sacContract.call(
    "transfer",
    new Address(params.payer).toScVal(),
    wAddressToScVal(params.wAddress),
    nativeToScVal(params.amountStroops, { type: "i128" })
  );

  const { txHash } = await submitAndWait(params.payer, op, params.signTx);
  return { txHash };
}

/**
 * Rail B settlement: Submits the attestor-signed deposit proof to `settle_direct_deposit`,
 * triggering on-chain Ed25519 verification, replay protection, and zero-loss split payouts.
 */
export async function settleDirectDepositOnChain(params: {
  submitter: string;
  muxedId: string;
  amountStroops: bigint;
  payer: string | null;
  depositTxHashHex: string;
  signatureHex: string;
  signTx: SignTransactionFn;
}): Promise<{ txHash: string; receiptId: string }> {
  const contract = new Contract(getContractId());
  const payerScVal = params.payer
    ? new Address(params.payer).toScVal()
    : xdr.ScVal.scvVoid();

  const op = contract.call(
    "settle_direct_deposit",
    nativeToScVal(BigInt(params.muxedId), { type: "u64" }),
    nativeToScVal(params.amountStroops, { type: "i128" }),
    payerScVal,
    nativeToScVal(Buffer.from(params.depositTxHashHex, "hex"), {
      type: "bytes",
    }),
    nativeToScVal(Buffer.from(params.signatureHex, "hex"), { type: "bytes" })
  );

  const { txHash, returnValue } = await submitAndWait(
    params.submitter,
    op,
    params.signTx
  );
  return {
    txHash,
    receiptId: BigInt(returnValue as bigint | number | string).toString(),
  };
}

/**
 * Rail B refund: Returns an unclaimed direct `W...` deposit back to its original sender
 * when the link is missing, cancelled, expired, or already paid.
 */
export async function refundDirectDepositOnChain(params: {
  submitter: string;
  muxedId: string;
  token: string;
  amountStroops: bigint;
  refundTo: string;
  depositTxHashHex: string;
  signatureHex: string;
  signTx: SignTransactionFn;
}): Promise<{ txHash: string }> {
  const contract = new Contract(getContractId());
  const op = contract.call(
    "refund_direct_deposit",
    nativeToScVal(BigInt(params.muxedId), { type: "u64" }),
    new Address(params.token).toScVal(),
    nativeToScVal(params.amountStroops, { type: "i128" }),
    new Address(params.refundTo).toScVal(),
    nativeToScVal(Buffer.from(params.depositTxHashHex, "hex"), {
      type: "bytes",
    }),
    nativeToScVal(Buffer.from(params.signatureHex, "hex"), { type: "bytes" })
  );

  const { txHash } = await submitAndWait(params.submitter, op, params.signTx);
  return { txHash };
}

export function createKeypairSigner(secretKey: string): SignTransactionFn {
  const kp = Keypair.fromSecret(secretKey);
  return async (xdrString: string) => {
    const tx = TransactionBuilder.fromXDR(
      xdrString,
      STELLAR_CONFIG.networkPassphrase
    );
    tx.sign(kp);
    return tx.toXDR();
  };
}
