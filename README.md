# OrbitPay

**Memo-less Smart Payment Links & Instant Zero-Loss Split-Settlement on Stellar Protocol 30 (`CAP-0084`)**

Built for **Stellar Hacks: Full Orbit (December 14–29, 2026)**.

---

## The Problem

Merchants, freelancers, SaaS teams, agencies, and DAOs accepting Stellar payments face two painful trade-offs:

1. **Fragile Manual Memos:** Sharing a single `G...` address requires payers to enter an exact `MEMO`. Forgotten or mistyped memos break invoice reconciliation and strand customer funds.
2. **Per-Invoice Deployment Overhead & Manual Splits:** Deploying a new account or contract per invoice wastes rent/fees, and splitting revenue across partners, contractors, and tax reserves requires error-prone manual follow-up transfers.

## The Solution — Powered by Protocol 30 (`CAP-0084`)

**OrbitPay** turns **one** audited Soroban contract (`C...`) into unlimited unique **CAP-0084 Muxed Contract Addresses (`W...`)** with **zero per-invoice contract deployments**, **zero memos**, and **atomic zero-loss stroop revenue splits** across up to 8 recipients.

### Dual-Rail Architecture

Because a raw SAC transfer to a `W...` address emits `{ amount, to_muxed_id }` without triggering a receiver callback, OrbitPay embraces the real Protocol 30 design with **two complementary settlement rails**:

- **Rail A — Trustless Atomic Checkout (`pay_muxed`):** Payers click a hosted checkout link (`/pay/[id]`). In a single atomic Soroban transaction, OrbitPay validates the `W...` `MuxedAddress`, executes a real SAC `transfer(payer, W..., amount)` (emitting native `{ amount, to_muxed_id }`), distributes shares using **Zero-Loss Stroop Arithmetic** (remainder stroops deterministically go to `splits[0]`, trapping 0 dust), and records an immutable on-chain `Receipt`.
- **Rail B — Direct External Memo-less `W...` Transfer (`settle_direct_deposit`):** Any external wallet or CLI sends a raw SAC transfer straight to the `W...` address with **no memo and no OrbitPay contract call**. OrbitPay's RPC event watcher (`/api/events/muxed`) detects `{ amount, to_muxed_id }`, `/api/attest-deposit` independently verifies the ledger transaction and signs an Ed25519 attestation, and `settle_direct_deposit` verifies the signature on-chain (`env.crypto().ed25519_verify`) with `deposit_tx_hash` replay protection before splitting payouts.

---

## Live Stellar Testnet Verification (Protocol 30)

Every contract ID, `W...` address, and transaction hash below is live and independently verifiable on **Stellar Testnet**:

| Artifact | Value / Link |
| :--- | :--- |
| **OrbitPay Contract ID** | [`CD5MQNCPI65XUX6IYV6ZABMWMDMIO6XPRZRWPFIJA7WRUHRRAAMHVCDT`](https://stellar.expert/explorer/testnet/contract/CD5MQNCPI65XUX6IYV6ZABMWMDMIO6XPRZRWPFIJA7WRUHRRAAMHVCDT) |
| **Native XLM SAC ID** | `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC` |
| **WASM Upload TX** | [`498c6b0a63d79b8d677e193f61ccc6504e5ebdcf7827a06678d14e351ef905ba`](https://stellar.expert/explorer/testnet/tx/498c6b0a63d79b8d677e193f61ccc6504e5ebdcf7827a06678d14e351ef905ba) |
| **Contract Deploy TX** | [`ca6cf7f25bfa78b3802c2c05af3479176ffad56945fd7aa878c8ee87391608ea`](https://stellar.expert/explorer/testnet/tx/ca6cf7f25bfa78b3802c2c05af3479176ffad56945fd7aa878c8ee87391608ea) |
| **Contract Init TX** | [`bf21e0b30794e379d6ab754bf0e7f629887965abf521c36bf0517bd966975aba`](https://stellar.expert/explorer/testnet/tx/bf21e0b30794e379d6ab754bf0e7f629887965abf521c36bf0517bd966975aba) |
| **Link `#100001` (`W...`)** | `WD5MQNCPI65XUX6IYV6ZABMWMDMIO6XPRZRWPFIJA7WRUHRRAAMHUAAAAAAAAAMGUFD7M` ([Create TX](https://stellar.expert/explorer/testnet/tx/82e534a486e08751f7b7e9284640dc0fcce14df219dc5141ea3bec6e87c2c837)) |
| **Rail A Atomic Split TX (`Receipt #1`)** | [`b197a84d7b8901e93d17033b7381cdb878794e8f11bd933c5c77fcc83ec408f6`](https://stellar.expert/explorer/testnet/tx/b197a84d7b8901e93d17033b7381cdb878794e8f11bd933c5c77fcc83ec408f6) — 25 XLM split 70/20/10 (`17.5 / 5 / 2.5 XLM`) with `to_muxed_id: 100001` |
| **Link `#100002` (`W...`)** | `WD5MQNCPI65XUX6IYV6ZABMWMDMIO6XPRZRWPFIJA7WRUHRRAAMHUAAAAAAAAAMGUISMM` ([Create TX](https://stellar.expert/explorer/testnet/tx/28b04284440f334b43ef100a978ea2910a86fc3910ddeeb860600a180020d359)) |
| **Rail B Direct `W...` Deposit TX** | [`8283845aa25393aa3aa24065826b856d8bf0a42f7cd1c3906ac179b688d1f63a`](https://stellar.expert/explorer/testnet/tx/8283845aa25393aa3aa24065826b856d8bf0a42f7cd1c3906ac179b688d1f63a) — Raw 10 XLM SAC transfer to `W...` (no OrbitPay call, no memo) |
| **Rail B Attested Settlement TX (`Receipt #2`)** | [`85c74a168643dab354c7275c35cc50f19694904423c04a295c90085da5d00dea`](https://stellar.expert/explorer/testnet/tx/85c74a168643dab354c7275c35cc50f19694904423c04a295c90085da5d00dea) — Ed25519 verified + 80/20 split (`8 / 2 XLM`) |
| **Link `#100003` (`W...`)** | `WD5MQNCPI65XUX6IYV6ZABMWMDMIO6XPRZRWPFIJA7WRUHRRAAMHUAAAAAAAAAMGUJXTY` ([Create TX](https://stellar.expert/explorer/testnet/tx/753b2c44db11ab73eda1a140c117de2d67641836d8ed7e31673cbb937d6e74b3)) — Open Single Invoice (50 XLM) ready for judges to pay |

---

## Tech Stack

- **Smart Contract:** Rust, `soroban-sdk 30.0.0`, `stellar-cli 30.0.1`, `wasm32v1-none` (19.8 KB optimized WASM with Spec Shaking v2), `#[contractevent]`, CAP-0084 `MuxedAddress`
- **Web App:** Next.js 16 (App Router, TypeScript), Tailwind CSS v4, `@stellar/stellar-sdk 17.5.0`, `@stellar/freighter-api 6.0.1`, `qrcode.react`
- **Wallet UX:** Supports both **Freighter / Varial** extension and a **1-Click Instant Testnet Wallet** (browser keypair auto-funded via Friendbot) so anyone can test real `W...` transactions in 10 seconds.

---

## How to Run

### 1. Start the Web App (One Command after Env Setup)

```bash
cd apps/web
cp .env.example .env.local   # PowerShell: Copy-Item .env.example .env.local
npm install
npm run dev
```

Open **http://localhost:3000**.

- **Rail A (Trustless Atomic Checkout)**, **Link Creation (`/create`)**, **W-Address Inspector (`/inspector`)**, and **Live On-Chain Proof (`/explore`)** work out of the box with zero secrets required.
- **Rail B (`/api/attest-deposit`)** requires `ORBITPAY_ATTESTOR_SECRET_HEX` matching the on-chain `attestor_pubkey` if you self-host your own deployment (see `scripts/deploy-testnet.ps1`).

### 2. Run Smart Contract Tests & Build WASM

```bash
cargo test
stellar contract build --optimize
```

All **14 unit & security tests** pass, covering:
- CAP-0084 `MuxedAddress` target & muxed ID enforcement (rejects plain `C...` or foreign contract `W...`)
- Zero-loss stroop rounding on indivisible amounts (`100` stroops & `1` stroop split `3334/3333/3333` -> 0 stroops trapped)
- Single-invoice double-payment prevention, exact amount validation, and expiry enforcement
- Reusable open-amount links and creator-only cancellation
- Rail B Ed25519 signature verification, forged signature rejection, balance checks, and `deposit_tx_hash` replay protection

### 3. Deploy Your Own Instance to Stellar Testnet

```powershell
.\scripts\deploy-testnet.ps1
```

---

## Project Structure

```text
orbitpay/
├── README.md
├── AGENTS.md                         # Machine-readable quickstart for judges
├── Cargo.toml                        # Rust workspace (soroban-sdk 30.0.0)
├── contracts/orbitpay/src/
│   ├── lib.rs                        # Core OrbitPay contract (Rail A + Rail B)
│   ├── split.rs                      # Zero-loss stroop split engine
│   ├── types.rs                      # Storage structs & #[contractevent] definitions
│   ├── errors.rs                     # Typed contract error enum
│   └── tests.rs                      # 14 unit & security tests
├── scripts/deploy-testnet.ps1        # Reproducible Testnet deploy & init script
└── apps/web/                         # Next.js 16 + Tailwind v4 + Stellar SDK 17.5.0
    ├── src/app/
    │   ├── page.tsx                  # Overview, CAP-0084 comparison & live links
    │   ├── create/page.tsx           # 2-column Zero-Deploy W... Split Studio
    │   ├── pay/[id]/page.tsx         # Hosted Checkout (Rail A + Rail B + Receipts)
    │   ├── inspector/page.tsx        # CAP-0084 W... Byte Decoder & Encoder
    │   ├── explore/page.tsx          # Live On-Chain Proof & Network Activity
    │   └── api/                      # friendbot, events/muxed, attest-deposit
    └── src/lib/stellar/              # muxed.ts, contract.ts, wallet.ts, config.ts
```

## Transparency & Scope Notes

- All smart contract interactions, `W...` addresses, SAC transfers, split payouts, and receipts are **100% live on Stellar Testnet** — nothing is mocked.
- Currently configured for Stellar Testnet Native XLM SAC (`CDLZFC...`); the contract itself is token-agnostic and works with any SEP-41 / SAC token (such as USDC or EURC) by passing its contract address to `create_link`.
- Rail B uses a single Ed25519 attestor key verified on-chain to bridge external raw SAC `to_muxed_id` events safely without allowing cross-merchant deposit misattribution; Rail A requires zero trust in any off-chain service.
