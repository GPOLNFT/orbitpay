# OrbitPay

> **One-sentence pitch:** OrbitPay lets freelancers, agencies, and teams get paid on Stellar with one shareable link per invoice — **no memo ever required** — and automatically splits every payment across partners, contractors, or tax vaults the instant it arrives.

Built for **Stellar Hacks: Full Orbit (December 14–29, 2026)**.

**Live Demo:** https://orbitpay-stellar.vercel.app  
**Contract (Stellar Testnet):** [`CD5MQNCPI65XUX6IYV6ZABMWMDMIO6XPRZRWPFIJA7WRUHRRAAMHVCDT`](https://stellar.expert/explorer/testnet/contract/CD5MQNCPI65XUX6IYV6ZABMWMDMIO6XPRZRWPFIJA7WRUHRRAAMHVCDT)

---

## Why OrbitPay Exists

* **The Problem:** Getting paid on Stellar today usually forces you to tell clients *"send to my address and don't forget to put `INV-42` in the memo!"* When someone forgets the memo, payments get lost in reconciliation. Even after payment lands, splitting revenue between partners, designers, and tax savings still has to be done by hand.
* **The Solution:** Create a link in 10 seconds, choose who gets what percentage (up to 8 wallets), and share one clean checkout page. Your client pays with 1 click (or scans a QR code from any wallet — no memo needed), and everyone receives their exact share automatically with a permanent on-chain receipt.

---

## Quick Start (1 Command)

```bash
cd apps/web
cp .env.example .env.local   # Windows PowerShell: Copy-Item .env.example .env.local
npm install
npm run dev
```

Open **http://localhost:3000** — click **Start / Connect → Free Instant Demo Wallet** to try creating a link and completing a real Stellar Testnet split payment in 15 seconds (no browser extension required).

* **Consumer UI:** `/` (Overview), `/create` (Payment Link Builder), `/pay/[id]` (Hosted Checkout), `/explore` (Live Activity & Receipts)
* **Technical Methodology & Developer Tools:** `/how-it-works` (Protocol 30 Architecture) & `/inspector` (`W...` Address Byte Decoder/Encoder)

---

## Technical Methodology (Under the Hood)

OrbitPay keeps the end-user experience as simple as Stripe while using **Stellar Protocol 30 ("Bell")** primitives underneath:

1. **Zero-Deploy Virtual Addresses (`CAP-0084` `W...`):** One deployed Soroban contract (`C...`) deterministically assigns a 64-bit unsigned integer ID to each payment link and encodes a unique SEP-23 `W...` Muxed Contract Address — supporting up to $2^{64}$ unique invoice addresses with zero extra contract deployments.
2. **Dual-Rail Settlement:**
   * **Rail A — Trustless Atomic Checkout (`pay_muxed`):** Inside one atomic Soroban transaction, the contract validates `to_muxed.address() == self`, extracts `to_muxed.id()`, executes a native CAP-0084 SAC `transfer(payer, W..., amount)` (emitting `{ amount, to_muxed_id }`), splits funds across all recipients, and stores an immutable `Receipt`.
   * **Rail B — External Direct `W...` Transfer (`settle_direct_deposit`):** Because raw SAC transfers to `W...` emit `{ amount, to_muxed_id }` without a receiver callback, OrbitPay's RPC event watcher (`/api/events/muxed`) detects external transfers, `/api/attest-deposit` independently verifies the ledger transaction and signs an Ed25519 attestation, and the contract verifies the signature on-chain (`ed25519_verify`) with `deposit_tx_hash` replay protection before splitting payouts.
3. **Zero-Loss Stroop Arithmetic:** Checked integer basis-point math (`sum == 10,000`) routes any indivisible remainder stroops deterministically to the primary recipient so 0 stroops are ever trapped in the contract.

---

## Live Stellar Testnet Verification (Protocol 30)

| Proof | Testnet Reference |
| :--- | :--- |
| **OrbitPay Contract ID** | [`CD5MQNCPI65XUX6IYV6ZABMWMDMIO6XPRZRWPFIJA7WRUHRRAAMHVCDT`](https://stellar.expert/explorer/testnet/contract/CD5MQNCPI65XUX6IYV6ZABMWMDMIO6XPRZRWPFIJA7WRUHRRAAMHVCDT) |
| **Contract Deploy TX** | [`ca6cf7f25bfa78b3802c2c05af3479176ffad56945fd7aa878c8ee87391608ea`](https://stellar.expert/explorer/testnet/tx/ca6cf7f25bfa78b3802c2c05af3479176ffad56945fd7aa878c8ee87391608ea) |
| **Contract Init TX** | [`bf21e0b30794e379d6ab754bf0e7f629887965abf521c36bf0517bd966975aba`](https://stellar.expert/explorer/testnet/tx/bf21e0b30794e379d6ab754bf0e7f629887965abf521c36bf0517bd966975aba) |
| **Rail A Atomic Split TX (`Receipt #1`)** | [`b197a84d7b8901e93d17033b7381cdb878794e8f11bd933c5c77fcc83ec408f6`](https://stellar.expert/explorer/testnet/tx/b197a84d7b8901e93d17033b7381cdb878794e8f11bd933c5c77fcc83ec408f6) — 25 XLM split 70/20/10 (`17.5 / 5 / 2.5 XLM`) |
| **Rail B Direct `W...` Deposit TX** | [`8283845aa25393aa3aa24065826b856d8bf0a42f7cd1c3906ac179b688d1f63a`](https://stellar.expert/explorer/testnet/tx/8283845aa25393aa3aa24065826b856d8bf0a42f7cd1c3906ac179b688d1f63a) — Raw 10 XLM SAC transfer to `W...` (zero memo) |
| **Rail B Attested Settlement TX (`Receipt #2`)** | [`85c74a168643dab354c7275c35cc50f19694904423c04a295c90085da5d00dea`](https://stellar.expert/explorer/testnet/tx/85c74a168643dab354c7275c35cc50f19694904423c04a295c90085da5d00dea) — Ed25519 verified + 80/20 split (`8 / 2 XLM`) |

---

## Smart Contract Tests & Build

```bash
cargo test                       # 14/14 unit & security tests passing
stellar contract build --optimize # 19.8 KB optimized WASM (Soroban SDK 30.0.0)
.\scripts\deploy-testnet.ps1     # Deploy & initialize your own Testnet instance
```

See [AGENTS.md](./AGENTS.md) for machine-readable run instructions and environment variables.

## Transparency & Scope Notes

- All smart contract interactions, `W...` addresses, split payouts, and receipts are **100% live on Stellar Testnet** — nothing is mocked.
- Currently preconfigured for Stellar Testnet native XLM SAC (`CDLZFC...`); the Soroban contract is token-agnostic and supports any SEP-41 / SAC token (e.g. USDC, EURC).
- Rail A requires zero off-chain trust; Rail B uses an on-chain verified Ed25519 attestor key to bridge external raw `to_muxed_id` deposits safely without cross-merchant misattribution.
