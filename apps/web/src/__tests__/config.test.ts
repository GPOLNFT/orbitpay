import { describe, expect, it } from "vitest";
import {
  STELLAR_CONFIG,
  displayToStroops,
  explorerAccountUrl,
  explorerContractUrl,
  explorerTxUrl,
  getTokenMeta,
  stroopsToDisplay,
  truncateAddress,
} from "@/lib/stellar/config";

describe("Stellar config & stroop arithmetic helpers", () => {
  it("formats stroops to human-readable XLM without floating-point drift", () => {
    expect(stroopsToDisplay(0n)).toBe("0");
    expect(stroopsToDisplay(1n)).toBe("0.0000001");
    expect(stroopsToDisplay("10000000")).toBe("1");
    expect(stroopsToDisplay(250000000n)).toBe("25");
    expect(stroopsToDisplay(175000000n)).toBe("17.5");
    expect(stroopsToDisplay(-5000000n)).toBe("-0.5");
    expect(stroopsToDisplay(100000000000n)).toBe("10,000");
  });

  it("parses display amounts into exact stroop bigints", () => {
    expect(displayToStroops("1")).toBe(10000000n);
    expect(displayToStroops("25.5")).toBe(255000000n);
    expect(displayToStroops("0.0000001")).toBe(1n);
    expect(displayToStroops("  10.25  ")).toBe(102500000n);
  });

  it("rejects invalid amounts and > 7 decimal places", () => {
    expect(() => displayToStroops("")).toThrow();
    expect(() => displayToStroops("-5")).toThrow();
    expect(() => displayToStroops("12.34.56")).toThrow();
    expect(() => displayToStroops("1.12345678")).toThrow();
    expect(() => displayToStroops("abc")).toThrow();
  });

  it("truncates long Stellar addresses cleanly and preserves short ones", () => {
    const addr = "CC6QNCFMTSBRP7MANJ6YBEHHHWWYKBMBCI5BYRPDC27E3NAF2LOAK5PN";
    expect(truncateAddress(addr, 6, 6)).toBe("CC6QNC…OAK5PN");
    expect(truncateAddress("SHORT", 6, 6)).toBe("SHORT");
    expect(truncateAddress("", 6, 6)).toBe("");
  });

  it("returns XLM metadata for known SAC and fallback for unknown tokens", () => {
    const xlm = getTokenMeta(STELLAR_CONFIG.xlmSacId);
    expect(xlm.symbol).toBe("XLM");
    expect(xlm.decimals).toBe(7);

    const unknown = getTokenMeta("CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABSC4");
    expect(unknown.symbol).toBe("TOKEN");
    expect(unknown.decimals).toBe(7);
  });

  it("builds valid Stellar Expert Testnet explorer URLs", () => {
    expect(explorerTxUrl("abc123")).toBe(
      "https://stellar.expert/explorer/testnet/tx/abc123"
    );
    expect(explorerContractUrl("C123")).toBe(
      "https://stellar.expert/explorer/testnet/contract/C123"
    );
    expect(explorerAccountUrl("G123")).toBe(
      "https://stellar.expert/explorer/testnet/account/G123"
    );
  });
});
