import { describe, expect, it } from "vitest";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

describe("In-memory sliding-window rate limiter", () => {
  it("allows requests up to maxRequests and blocks the next one", () => {
    const key = `test-rl-${Date.now()}-${Math.random()}`;
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);

    const blocked = checkRateLimit(key, 2, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThanOrEqual(1);
  });

  it("isolates buckets by key", () => {
    const suffix = `${Date.now()}-${Math.random()}`;
    expect(checkRateLimit(`a:${suffix}`, 1, 60_000).allowed).toBe(true);
    expect(checkRateLimit(`a:${suffix}`, 1, 60_000).allowed).toBe(false);
    expect(checkRateLimit(`b:${suffix}`, 1, 60_000).allowed).toBe(true);
  });

  it("extracts first IP from x-forwarded-for or falls back to x-real-ip", () => {
    const h1 = new Headers({ "x-forwarded-for": "203.0.113.1, 10.0.0.1" });
    expect(getClientIp(h1)).toBe("203.0.113.1");

    const h2 = new Headers({ "x-real-ip": "198.51.100.2" });
    expect(getClientIp(h2)).toBe("198.51.100.2");

    expect(getClientIp(new Headers())).toBe("unknown");
  });
});
