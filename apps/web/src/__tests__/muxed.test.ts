import { describe, expect, it } from "vitest";
import { StrKey, scValToNative } from "@stellar/stellar-sdk";
import {
  decodeWAddress,
  encodeWAddress,
  isValidWAddress,
  wAddressToScVal,
} from "@/lib/stellar/muxed";

const SAMPLE_CONTRACT =
  "CC6QNCFMTSBRP7MANJ6YBEHHHWWYKBMBCI5BYRPDC27E3NAF2LOAK5PN";

describe("CAP-0084 W... Muxed Contract Address helpers", () => {
  it("encodes and decodes invoice #100001 round-trip", () => {
    const w = encodeWAddress(SAMPLE_CONTRACT, 100001);
    expect(w.startsWith("W")).toBe(true);
    expect(isValidWAddress(w)).toBe(true);

    const decoded = decodeWAddress(w);
    expect(decoded.contractId).toBe(SAMPLE_CONTRACT);
    expect(decoded.muxedId).toBe("100001");
    expect(decoded.byteLength).toBe(40);
    expect(decoded.contractBytesHex).toHaveLength(64);
    expect(decoded.muxedIdBytesHex).toBe("00000000000186a1");
  });

  it("handles muxedId 0 and u64::MAX boundaries", () => {
    const wZero = encodeWAddress(SAMPLE_CONTRACT, 0n);
    expect(decodeWAddress(wZero).muxedId).toBe("0");

    const maxU64 = "18446744073709551615";
    const wMax = encodeWAddress(SAMPLE_CONTRACT, maxU64);
    const decodedMax = decodeWAddress(wMax);
    expect(decodedMax.muxedId).toBe(maxU64);
    expect(decodedMax.muxedIdBytesHex).toBe("ffffffffffffffff");
  });

  it("rejects negative or > u64::MAX muxed IDs", () => {
    expect(() => encodeWAddress(SAMPLE_CONTRACT, -1n)).toThrow();
    expect(() =>
      encodeWAddress(SAMPLE_CONTRACT, 18446744073709551616n)
    ).toThrow();
  });

  it("rejects non-contract IDs (G... or invalid strings)", () => {
    expect(() => encodeWAddress("NOT_A_CONTRACT", 1)).toThrow();
    expect(() =>
      encodeWAddress(
        "GBIOGQAUVG3H4PE7LPGJTFM3RTOO4PHVENDX67IIR3WZ2WCPAID42ONG",
        1
      )
    ).toThrow();
  });

  it("validates W... strings and rejects C... / G... / malformed strings", () => {
    const w = encodeWAddress(SAMPLE_CONTRACT, 42);
    expect(isValidWAddress(`  ${w}  `)).toBe(true);
    expect(isValidWAddress(SAMPLE_CONTRACT)).toBe(false);
    expect(isValidWAddress("")).toBe(false);
    expect(isValidWAddress("W_BAD_ADDRESS")).toBe(false);
  });

  it("throws on decodeWAddress with invalid input", () => {
    expect(() => decodeWAddress(SAMPLE_CONTRACT)).toThrow();
    expect(() => decodeWAddress("invalid")).toThrow();
  });

  it("converts valid W... address to ScAddress::MuxedContract ScVal", () => {
    const w = encodeWAddress(SAMPLE_CONTRACT, 100003);
    const scVal = wAddressToScVal(w);
    expect(scVal).toBeTruthy();
    expect(scValToNative(scVal)).toBe(w);
    expect(StrKey.isValidMuxedContract(w)).toBe(true);
  });

  it("throws on wAddressToScVal with non-muxed address", () => {
    expect(() => wAddressToScVal(SAMPLE_CONTRACT)).toThrow();
  });
});
