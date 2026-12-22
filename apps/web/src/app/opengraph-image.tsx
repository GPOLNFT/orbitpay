import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "OrbitPay | One Link, Zero Memos, Instant Splits on Stellar";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background:
            "radial-gradient(circle at 80% 25%, rgba(79,70,229,0.32), transparent 55%), radial-gradient(circle at 20% 85%, rgba(16,185,129,0.22), transparent 55%), #080C16",
          color: "#F8FAFC",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <div
            style={{
              width: "60px",
              height: "60px",
              borderRadius: "16px",
              background: "linear-gradient(135deg, #6366F1, #0F172A)",
              border: "2px solid rgba(255,255,255,0.22)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <div
              style={{
                width: "22px",
                height: "22px",
                borderRadius: "999px",
                background: "#10B981",
              }}
            />
          </div>
          <div style={{ fontSize: "42px", fontWeight: 800, letterSpacing: "-0.03em", display: "flex" }}>
            <span>Orbit</span>
            <span style={{ color: "#34D399" }}>Pay</span>
          </div>
          <div
            style={{
              marginLeft: "auto",
              padding: "10px 20px",
              borderRadius: "999px",
              background: "rgba(255,255,255,0.08)",
              border: "1px solid rgba(255,255,255,0.16)",
              color: "#6EE7B7",
              fontSize: "20px",
              fontWeight: 700,
            }}
          >
            Stellar Protocol 30 (CAP-0084)
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "960px" }}>
          <div style={{ fontSize: "62px", fontWeight: 800, lineHeight: 1.08, letterSpacing: "-0.03em" }}>
            One Link. Zero Memos. Instant Revenue Splits.
          </div>
          <div style={{ fontSize: "28px", color: "#CBD5E1", lineHeight: 1.4 }}>
            Create a shareable Stellar payment link in seconds and split every incoming payment across up to 8 wallets automatically.
          </div>
        </div>

        <div style={{ display: "flex", gap: "20px", fontSize: "22px", color: "#94A3B8", fontWeight: 600 }}>
          <span>orbitpay-stellar.vercel.app</span>
          <span>•</span>
          <span>1-Click Atomic Checkout</span>
          <span>•</span>
          <span>QR &amp; Direct Wallet Support</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
