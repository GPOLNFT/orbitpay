import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mockFetchPaymentLink = vi.fn();

vi.mock("@/lib/stellar/contract", () => ({
  fetchPaymentLink: (...args: unknown[]) => mockFetchPaymentLink(...args),
  checkTxSettled: vi.fn().mockResolvedValue(false),
}));

describe("OrbitPay API Route Guards & Validation", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.resetModules();
    mockFetchPaymentLink.mockReset();
    process.env = {
      ...originalEnv,
      NEXT_PUBLIC_ORBITPAY_CONTRACT_ID:
        "CC6QNCFMTSBRP7MANJ6YBEHHHWWYKBMBCI5BYRPDC27E3NAF2LOAK5PN",
      ORBITPAY_ATTESTOR_SECRET_HEX:
        "1111111111111111111111111111111111111111111111111111111111111111",
    };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("POST /api/friendbot rejects invalid Stellar public keys with 400", async () => {
    const { POST } = await import("@/app/api/friendbot/route");
    const req = new NextRequest("http://localhost/api/friendbot", {
      method: "POST",
      headers: { "content-type": "application/json", "x-real-ip": "10.0.0.1" },
      body: JSON.stringify({ publicKey: "INVALID_KEY" }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toContain("Invalid");
  });

  it("POST /api/friendbot enforces rate limiting after 15 requests/min", async () => {
    const { POST } = await import("@/app/api/friendbot/route");
    for (let i = 0; i < 15; i++) {
      const req = new NextRequest("http://localhost/api/friendbot", {
        method: "POST",
        headers: { "content-type": "application/json", "x-real-ip": "10.9.9.9" },
        body: JSON.stringify({ publicKey: "BAD" }),
      });
      const res = await POST(req);
      expect(res.status).toBe(400);
    }
    const blockedReq = new NextRequest("http://localhost/api/friendbot", {
      method: "POST",
      headers: { "content-type": "application/json", "x-real-ip": "10.9.9.9" },
      body: JSON.stringify({ publicKey: "BAD" }),
    });
    const blockedRes = await POST(blockedReq);
    expect(blockedRes.status).toBe(429);
  });

  it("POST /api/attest-deposit returns 500 if attestor secret is missing", async () => {
    delete process.env.ORBITPAY_ATTESTOR_SECRET_HEX;
    const { POST } = await import("@/app/api/attest-deposit/route");
    const req = new NextRequest("http://localhost/api/attest-deposit", {
      method: "POST",
      headers: { "content-type": "application/json", "x-real-ip": "10.1.1.1" },
      body: JSON.stringify({ txHash: "a".repeat(64), muxedId: "100001" }),
    });
    const res = await POST(req);
    expect(res.status).toBe(500);
  });

  it("POST /api/attest-deposit rejects invalid txHash, muxedId, and mode", async () => {
    const { POST } = await import("@/app/api/attest-deposit/route");

    const badTx = await POST(
      new NextRequest("http://localhost/api/attest-deposit", {
        method: "POST",
        headers: { "content-type": "application/json", "x-real-ip": "10.1.1.2" },
        body: JSON.stringify({ txHash: "short", muxedId: "100001" }),
      })
    );
    expect(badTx.status).toBe(400);

    const badId = await POST(
      new NextRequest("http://localhost/api/attest-deposit", {
        method: "POST",
        headers: { "content-type": "application/json", "x-real-ip": "10.1.1.2" },
        body: JSON.stringify({ txHash: "a".repeat(64), muxedId: "not-a-num" }),
      })
    );
    expect(badId.status).toBe(400);

    const badMode = await POST(
      new NextRequest("http://localhost/api/attest-deposit", {
        method: "POST",
        headers: { "content-type": "application/json", "x-real-ip": "10.1.1.2" },
        body: JSON.stringify({
          txHash: "a".repeat(64),
          muxedId: "100001",
          mode: "hack",
        }),
      })
    );
    expect(badMode.status).toBe(400);
  });

  it("POST /api/attest-deposit returns 404 when TX has no matching W... deposit event", async () => {
    const { rpc } = await import("@stellar/stellar-sdk");
    vi.spyOn(rpc.Server.prototype, "getTransaction").mockResolvedValue({
      status: "SUCCESS",
    } as Awaited<ReturnType<InstanceType<typeof rpc.Server>["getTransaction"]>>);

    mockFetchPaymentLink.mockResolvedValue({
      muxedId: "100001",
      status: "Active",
      expiresAt: 0,
    });
    const { POST } = await import("@/app/api/attest-deposit/route");
    const res = await POST(
      new NextRequest("http://localhost/api/attest-deposit", {
        method: "POST",
        headers: { "content-type": "application/json", "x-real-ip": "10.1.1.3" },
        body: JSON.stringify({
          txHash: "b".repeat(64),
          muxedId: "100001",
          mode: "refund",
        }),
      })
    );
    expect(res.status).toBe(404);
    const json = await res.json();
    expect(json.error).toContain("No matching");
  });

  it("POST /api/attest-deposit rejects non-existent transaction hash", async () => {
    const { rpc } = await import("@stellar/stellar-sdk");
    vi.spyOn(rpc.Server.prototype, "getTransaction").mockResolvedValue({
      status: "NOT_FOUND",
    } as Awaited<ReturnType<InstanceType<typeof rpc.Server>["getTransaction"]>>);

    const { POST } = await import("@/app/api/attest-deposit/route");
    const res = await POST(
      new NextRequest("http://localhost/api/attest-deposit", {
        method: "POST",
        headers: { "content-type": "application/json", "x-real-ip": "10.1.1.4" },
        body: JSON.stringify({
          txHash: "c".repeat(64),
          muxedId: "100001",
          mode: "settle",
        }),
      })
    );
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toContain("NOT_FOUND");
  });

  it("GET /api/events/muxed returns 500 when contract ID is not configured", async () => {
    process.env.NEXT_PUBLIC_ORBITPAY_CONTRACT_ID = "";
    const { GET } = await import("@/app/api/events/muxed/route");
    const req = new NextRequest("http://localhost/api/events/muxed");
    const res = await GET(req);
    expect(res.status).toBe(500);
  });
});
