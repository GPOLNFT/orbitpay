import {
  Address,
  StrKey,
  encodeMuxedContractAddress,
  xdr,
} from "@stellar/stellar-sdk";

export interface DecodedWAddress {
  wAddress: string;
  contractId: string;
  muxedId: string;
  rawHex: string;
  contractBytesHex: string;
  muxedIdBytesHex: string;
  byteLength: number;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Encodes a Soroban contract ID (`C...`) and a 64-bit unsigned integer ID
 * into a Protocol 30 CAP-0084 Muxed Contract Address (`W...`).
 */
export function encodeWAddress(
  contractId: string,
  muxedId: string | bigint | number
): string {
  if (!StrKey.isValidContract(contractId)) {
    throw new Error("Invalid contract ID (expected C... address).");
  }
  const idBigInt = BigInt(muxedId);
  if (idBigInt < 0n || idBigInt > 18446744073709551615n) {
    throw new Error("Muxed ID must be a valid unsigned 64-bit integer.");
  }
  return encodeMuxedContractAddress(contractId, idBigInt.toString());
}

/**
 * Validates whether a string is a syntactically valid CAP-0084 `W...` address.
 */
export function isValidWAddress(value: string): boolean {
  try {
    return StrKey.isValidMuxedContract(value.trim());
  } catch {
    return false;
  }
}

/**
 * Decodes a CAP-0084 `W...` address into its base contract ID (`C...`),
 * 64-bit unsigned integer muxed ID, and raw byte layout for inspection.
 */
export function decodeWAddress(wAddress: string): DecodedWAddress {
  const trimmed = wAddress.trim();
  if (!StrKey.isValidMuxedContract(trimmed)) {
    throw new Error("Invalid CAP-0084 Muxed Contract Address (expected W...).");
  }
  const raw = StrKey.decodeMuxedContract(trimmed);
  if (raw.length !== 40) {
    throw new Error(`Unexpected muxed contract payload length: ${raw.length}`);
  }
  const contractBytes = raw.subarray(0, 32);
  const idBytes = raw.subarray(32, 40);
  const view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  const muxedId = view.getBigUint64(32, false).toString();
  const contractId = StrKey.encodeContract(Buffer.from(contractBytes));

  return {
    wAddress: trimmed,
    contractId,
    muxedId,
    rawHex: bytesToHex(raw),
    contractBytesHex: bytesToHex(contractBytes),
    muxedIdBytesHex: bytesToHex(idBytes),
    byteLength: raw.length,
  };
}

/**
 * Converts a `W...` strkey directly into an `xdr.ScVal` (ScAddress::MuxedContract)
 * ready to pass to `pay_muxed` or SAC `transfer`.
 */
export function wAddressToScVal(wAddress: string): xdr.ScVal {
  const trimmed = wAddress.trim();
  if (!StrKey.isValidMuxedContract(trimmed)) {
    throw new Error("Expected a valid CAP-0084 W... address.");
  }
  return Address.fromString(trimmed).toScVal();
}
