# OrbitPay

[![OrbitPay CI](https://github.com/GPOLNFT/orbitpay/actions/workflows/ci.yml/badge.svg)](https://github.com/GPOLNFT/orbitpay/actions/workflows/ci.yml)

> **One-sentence pitch:** Every invoice is a Stellar Protocol 30 (CAP-0084) `W...` muxed contract address: one shared Soroban contract mints unlimited deploy-free payment links with zero memos required and automatically splits every incoming payment across up to 8 wallets.

Built for **Stellar Hacks: Full Orbit (December 14 to 29, 2026)**.

---

## Judges Start Here (60-Second Verification)

| What to Check | Direct Link / Command |
| :--- | :--- |
| **1. Live Web App (Testnet)** | https://orbitpay-stellar.vercel.app |
| **2. 73-Second Demo Video & X Post** | [Watch Demo on YouTube](https://youtu.be/kG8_vfY36r0) \| [X Announcement](https://x.com/gvnplt/status/2134413694964486518) |
| **3. Instant 1-Click Test** | Open [`/pay/100001`](https://orbitpay-stellar.vercel.app/pay/100001) or [`/pay/100003`](https://orbitpay-stellar.vercel.app/pay/100003) and click **Pay with Free Demo Wallet** (auto-funds 10,000 test XLM, no extension needed) |
| **4. Contract & Proofs** | [`CC6QNCFMTSBRP7MANJ6YBEHHHWWYKBMBCI5BYRPDC27E3NAF2LOAK5PN`](https://stellar.expert/explorer/testnet/contract/CC6QNCFMTSBRP7MANJ6YBEHHHWWYKBMBCI5BYRPDC27E3NAF2LOAK5PN) \| [Architecture & 8 Verified TXs](https://orbitpay-stellar.vercel.app/how-it-works) |
| **5. Run All 45 Automated Tests** | `cargo test` (`21/21` Rust unit, real-auth, refund guard, property tests) + `npm --prefix apps/web test` (`24/24` Web & API route tests) |
| **6. CI & Local Web Build** | `npm --prefix apps/web run lint && npm --prefix apps/web test && npm --prefix apps/web run build` (Green GitHub Actions CI, Node `>= 20.9.0`) |

### Live Testnet Activity

* **47 payment links** created (`#100001` to `#100047`) on Stellar Testnet
* **73 settled split payments** (`8` direct `W...` wallet settlements), with **0 stroops** remaining locked in the contract
* **1 link cancellation** and **1 direct-deposit refund** verified on-chain
* Live receipts & activity: [https://orbitpay-stellar.vercel.app/explore](https://orbitpay-stellar.vercel.app/explore)
* User guide, Dual-Rail trust diagram, cost benchmark & roadmap: [https://orbitpay-stellar.vercel.app/how-it-works](https://orbitpay-stellar.vercel.app/how-it-works)

<p align="center">
  <img src="./docs/images/hero.png" alt="OrbitPay Overview" width="49%" />
  <img src="./docs/images/receipt.png" alt="OrbitPay Instant Split Receipt" width="49%" />
</p>

---

## Why OrbitPay Exists

* **The Problem:** Getting paid on Stellar today usually forces you to tell clients *"send to my address and don't forget to put `INV-42` in the memo!"* When someone forgets the memo, payments get lost in reconciliation. Even after payment lands, splitting revenue between partners, designers, and tax savings still has to be done by hand.
* **The Solution:** Create a link in 10 seconds, choose who gets what percentage (up to 8 wallets), and share one clean checkout page. Your client pays with 1 click (or scans a QR code from any wallet with zero memo needed), and everyone receives their exact share automatically with a permanent on-chain receipt.

---

## Quick Start (1 Command)

Requires **Node.js `>= 20.9.0`** (for Next.js 16).

```bash
cd apps/web
cp .env.example .env.local   # Windows PowerShell: Copy-Item .env.example .env.local
npm install
npm run dev
```

Open **http://localhost:3000** and click **Connect -> Free Demo Wallet** to try creating a link and completing a real Stellar Testnet split payment in 15 seconds (no browser extension required).

* **Consumer UI:** `/` (Overview), `/create` (Payment Link Builder), `/pay/[id]` (Hosted Checkout), `/explore` (Live Activity & Receipts)
* **Technical Methodology & Developer Tools:** `/how-it-works` (Protocol 30 Architecture) & `/inspector` (`W...` Address Byte Decoder/Encoder)

---

## Why OrbitPay vs. Traditional Stellar Payment Links

| Capability | Classic `G...` + Memo | Per-Invoice Contract Deploy | **OrbitPay (CAP-0084 `W...`)** |
| :--- | :--- | :--- | :--- |
| **Client Experience** | Must type exact `MEMO` (risk of lost funds) | Zero memo | **Zero memo** (checkout link or QR) |
| **Deployment Cost per Invoice** | None, but shared inbox | New contract deploy + rent per invoice | **Zero extra deploys** ($2^{64}$ IDs in 1 contract) |
| **Revenue Splitting** | Manual follow-up transfers | Custom per-contract logic | **Atomic zero-loss stroop splits** (up to 8 wallets) |
| **External Wallet Compatibility** | Requires memo | Requires contract call | **Dual-Rail** (Atomic Checkout + Direct `W...` SAC transfer) |

---

## Technical Methodology (Under the Hood)

OrbitPay keeps the end-user experience as simple as Stripe while using **Stellar Protocol 30 ("Bell")** primitives — **already live on both Stellar Mainnet and Testnet (activated November 2026)**:

1. **Zero-Deploy Virtual Addresses (`CAP-0084` `W...`):** One deployed Soroban contract (`C...`) deterministically assigns a 64-bit unsigned integer ID to each payment link and encodes a unique SEP-23 `W...` Muxed Contract Address — supporting up to $2^{64}$ unique invoice addresses with zero extra contract deployments.
2. **Dual-Rail Settlement:**
   * **Rail A — Trustless Atomic Checkout (`pay_muxed`):** Inside one atomic Soroban transaction, the contract validates `to_muxed.address() == self`, extracts `to_muxed.id()`, executes a native CAP-0084 SAC `transfer(payer, W..., amount)` (emitting `{ amount, to_muxed_id }`), splits funds across all recipients, and stores an immutable `Receipt`.
   * **Rail B — External Direct `W...` Transfer (`settle_direct_deposit`):** Because raw SAC transfers to `W...` emit `{ amount, to_muxed_id }` without a receiver callback, OrbitPay's RPC event watcher (`/api/events/muxed`) detects external transfers, `/api/attest-deposit` independently verifies the ledger transaction and signs an Ed25519 attestation, and the contract verifies the signature on-chain (`ed25519_verify`) with `deposit_tx_hash` replay protection before splitting payouts.
3. **Zero-Loss Stroop Arithmetic:** Checked integer basis-point math (`sum == 10,000`) routes any indivisible remainder stroops deterministically to the primary recipient so 0 stroops are ever trapped in the contract.

---

## Security & Threat Model

* **Rail A (Default Checkout):** **100% trustless.** Requires zero off-chain services or attestors; transfer and split execute atomically in one Soroban transaction.
* **Rail B Attestor Scope, Signed Payer & Refund Protection:**
  * **Why an attestor is needed:** Under CAP-0084, a raw SAC transfer to `W...` does not invoke a callback on the receiving contract. Without verification, a malicious caller could claim someone else's `W...` deposit for their own link or spoof the receipt's `payer`.
  * **On-chain safeguards:** The contract verifies an Ed25519 signature over `(ORBITPAY_DIRECT_V1 || contract_id || muxed_id || token || amount || payer || deposit_tx_hash)`, checks `token_client.balance(self) >= amount`, and records `SettledTx(deposit_tx_hash)` in persistent storage to block replay attacks.
  * **Stuck-fund rescue (`refund_direct_deposit`):** If someone sends a raw `W...` deposit to a cancelled, expired, already-paid, or non-existent link, the attestor signs a separate `ORBITPAY_REFUND_V1` proof and `refund_direct_deposit` returns the exact amount back to the original sender with replay protection. Both the contract (`LinkStillActive`) and `/api/attest-deposit` enforce that active, non-expired links cannot be refunded — ensuring funds are never permanently locked while protecting merchants from premature refunds.
  * **Key rotation & compromise:** The contract admin can rotate the attestor key at any time via `set_attestor(new_attestor_pubkey)` without redeploying. Compromising the attestor cannot drain already-settled payouts (split funds leave the contract immediately) and only affects unsettled direct `W...` deposits currently sitting in the contract.
* **Demo Wallet Security Model (`Free Demo Wallet`):**
  * Generates a **per-browser ephemeral `Keypair.random()`** client-side in `localStorage` (`orbitpay_quick_testnet_secret_v1`), funded solely with Testnet Friendbot XLM.
  * **Zero server-side custody** and **never shared across users**. Intended strictly for frictionless Testnet evaluation; production/mainnet users connect Freighter / Varial.

---

## Live Stellar Testnet Verification (Protocol 30)

| Proof | Testnet Reference |
| :--- | :--- |
| **OrbitPay Contract ID** | [`CC6QNCFMTSBRP7MANJ6YBEHHHWWYKBMBCI5BYRPDC27E3NAF2LOAK5PN`](https://stellar.expert/explorer/testnet/contract/CC6QNCFMTSBRP7MANJ6YBEHHHWWYKBMBCI5BYRPDC27E3NAF2LOAK5PN) |
| **Contract Deploy TX** | [`2bf15582e5a515bbfa82771b4c1e0c2cc86a553627ac5ff8369867d6cd6a7db4`](https://stellar.expert/explorer/testnet/tx/2bf15582e5a515bbfa82771b4c1e0c2cc86a553627ac5ff8369867d6cd6a7db4) |
| **Contract Init TX** | [`df48976c0802921bee4dcacafb84afd6cfe63e3604ee9fcce30954cbdcfc99b4`](https://stellar.expert/explorer/testnet/tx/df48976c0802921bee4dcacafb84afd6cfe63e3604ee9fcce30954cbdcfc99b4) |
| **Rail A Atomic Split TX (`Receipt #1`)** | [`f973371467952cf745e6be26d6dad5bc70617169d45419f605e974507d5d8cce`](https://stellar.expert/explorer/testnet/tx/f973371467952cf745e6be26d6dad5bc70617169d45419f605e974507d5d8cce) — 25 XLM split 70/20/10 (`17.5 / 5 / 2.5 XLM`) |
| **Rail B Direct `W...` Deposit TX** | [`896249d01d820cc7d473f5ea1d2084da096ddb961714095d7e9da77a319cdbf6`](https://stellar.expert/explorer/testnet/tx/896249d01d820cc7d473f5ea1d2084da096ddb961714095d7e9da77a319cdbf6) — Raw 10 XLM SAC transfer to `W...` (zero memo) |
| **Rail B Attested Settlement TX (`Receipt #2`)** | [`efa82e7042fe6e7de2291ab7d3da9b3fda8f68ab919f572a9910d58c2d64acb1`](https://stellar.expert/explorer/testnet/tx/efa82e7042fe6e7de2291ab7d3da9b3fda8f68ab919f572a9910d58c2d64acb1) — Ed25519 verified (with signed `payer`) + 80/20 split (`8 / 2 XLM`) |
| **Link Cancel TX (`Link #100007`)** | [`2180350ca46a6d6d6f4b6a3b378f6b962b5b6f0dcef7224d90357bbee4502b81`](https://stellar.expert/explorer/testnet/tx/2180350ca46a6d6d6f4b6a3b378f6b962b5b6f0dcef7224d90357bbee4502b81) (Creator cancels payment link, `link_cancelled_event`) |
| **Direct Deposit to Cancelled Link (`Link #100007`)** | [`cce52e95660e84af62e8afed3d27fcb7aa640464045f7e9de035fb91512dde79`](https://stellar.expert/explorer/testnet/tx/cce52e95660e84af62e8afed3d27fcb7aa640464045f7e9de035fb91512dde79) (2 XLM sent directly to cancelled `W...` address) |
| **Direct Deposit Refund TX (`Link #100007`)** | [`c1d975983a8cacb0262c6052befa3e7c1ed2577b0ca154e0a3ddd2d34c47ff14`](https://stellar.expert/explorer/testnet/tx/c1d975983a8cacb0262c6052befa3e7c1ed2577b0ca154e0a3ddd2d34c47ff14) (Attested `refund_direct_deposit` returns 2 XLM to sender) |

### Measured Stellar Testnet Cost & Step Comparison

Measured directly from Horizon Testnet `fee_charged` on our verified transactions above:

| Operation | Per-Invoice Contract / Classic Memo | OrbitPay (CAP-0084) | Measured Difference |
| :--- | :--- | :--- | :--- |
| **New Invoice Address** | Deploy + init contract (`~254.15 XLM` once per contract) | `create_link` (`1.58 XLM`, zero deploys) | **99.3% cheaper per invoice** |
| **3-Way Split Checkout** | 1 memo transfer + 3 manual split TXs | `pay_muxed` (`1.55 XLM`, 1 TX, 1 signature) | **1 atomic TX, 0 memos** |
| **Direct `W...` Transfer** | Classic transfer + manual memo reconciliation | `transfer` to `W...` (`0.00065 XLM`) | **Zero memo errors** |
| **Cancel & Refund** | Manual off-chain customer support | `cancel_link` (`0.00042 XLM`) + `refund` (`0.33 XLM`) | **Zero trapped funds** |

---

## Smart Contract Tests & Build

```bash
cargo test                        # 21/21 Rust unit, auth, refund & property invariant tests passing
npm --prefix apps/web test        # 24/24 TypeScript, StrKey W..., rate-limit & API route tests passing
stellar contract build --optimize # 22.2 KB optimized WASM (Soroban SDK 30.0.0)
npm --prefix apps/web run lint    # TypeScript strict check
.\scripts\deploy-testnet.ps1      # Deploy & initialize your own Testnet instance
```

See [AGENTS.md](./AGENTS.md) for machine-readable run instructions and environment variables.

## Transparency, Scope & Known Limitations

- All smart contract interactions, `W...` addresses, split payouts, and receipts are **100% live on Stellar Testnet** — nothing is mocked.
- **Testnet Configuration:** Frontend network passphrase and Stellar Expert links are currently configured for **Stellar Testnet** (`CDLZFC...` native XLM SAC). The Soroban contract itself is token-agnostic and works with any SEP-41 / SAC token (such as USDC or EURC).
- **Event Scanner Window:** `/api/events/muxed` scans the latest `10,000` Testnet ledgers (~14 hours) with a 15-second cache, and manual **Check for Payment** / settlement triggers bypass cache (`?fresh=1`) while surfacing clear `#16` (`TxAlreadySettled`) feedback. Older external deposits can still be settled or refunded directly by pasting their transaction hash into the Manual Recovery box on `/pay/[id]`.
- **Init & Deployment Model:** `init` sets `Admin` once (`AlreadyInitialized` guard) and is executed atomically right after `stellar contract deploy` in `scripts/deploy-testnet.ps1` (single-deployer setup).
- **Rail B Trust Scope & Batch TX Assumption:** Rail A requires zero off-chain trust. Rail B uses a single Ed25519 attestor key with `set_attestor` rotation and `refund_direct_deposit` rescue (a multi-sig/threshold attestor is planned for mainnet), and assumes one `W...` deposit target/sender per external transaction hash (`SettledTx` is keyed by `tx_hash`).
- **Storage TTL:** Persistent links and receipts extend TTL to ~180 days on write (`3,110,400` ledgers); mainnet production would add a `RestoreFootprint` UI helper for dormant entries older than 6 months.
