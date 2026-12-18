# OrbitPay

> **One-sentence pitch:** OrbitPay lets freelancers, agencies, and teams get paid on Stellar with one shareable link per invoice — **no memo ever required** — and automatically splits every payment across partners, contractors, or tax vaults the instant it arrives.

Built for **Stellar Hacks: Full Orbit (December 14–29, 2026)**.

**Live Demo:** https://orbitpay-stellar.vercel.app  
**Contract (Stellar Testnet):** [`CAICCH5IUXUMVZ22QIBS6WDOHE6NHBIBJ7OJKGOT7TFJTVWW4NDDENC4`](https://stellar.expert/explorer/testnet/contract/CAICCH5IUXUMVZ22QIBS6WDOHE6NHBIBJ7OJKGOT7TFJTVWW4NDDENC4)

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
  * **Stuck-fund rescue (`refund_direct_deposit`):** If someone sends a raw `W...` deposit to a cancelled, expired, already-paid, or non-existent link, the attestor signs a separate `ORBITPAY_REFUND_V1` proof and `refund_direct_deposit` returns the exact amount back to the original sender with replay protection — ensuring funds are never permanently locked.
  * **Key rotation & compromise:** The contract admin can rotate the attestor key at any time via `set_attestor(new_attestor_pubkey)` without redeploying. Compromising the attestor cannot drain already-settled payouts (split funds leave the contract immediately) and only affects unsettled direct `W...` deposits currently sitting in the contract.
* **Demo Wallet Security Model (`Free Demo Wallet`):**
  * Generates a **per-browser ephemeral `Keypair.random()`** client-side in `localStorage` (`orbitpay_quick_testnet_secret_v1`), funded solely with Testnet Friendbot XLM.
  * **Zero server-side custody** and **never shared across users**. Intended strictly for frictionless Testnet evaluation; production/mainnet users connect Freighter / Varial.

---

## Live Stellar Testnet Verification (Protocol 30)

| Proof | Testnet Reference |
| :--- | :--- |
| **OrbitPay Contract ID** | [`CAICCH5IUXUMVZ22QIBS6WDOHE6NHBIBJ7OJKGOT7TFJTVWW4NDDENC4`](https://stellar.expert/explorer/testnet/contract/CAICCH5IUXUMVZ22QIBS6WDOHE6NHBIBJ7OJKGOT7TFJTVWW4NDDENC4) |
| **Contract Deploy TX** | [`607f2240312e60bc1b121cd3654fbe3357a5419f498049e10fb51b77f862ca7c`](https://stellar.expert/explorer/testnet/tx/607f2240312e60bc1b121cd3654fbe3357a5419f498049e10fb51b77f862ca7c) |
| **Contract Init TX** | [`854bfe58f09d0aabbc94f5abd9db7002efa556ef61906ffadedbbc627d9572f7`](https://stellar.expert/explorer/testnet/tx/854bfe58f09d0aabbc94f5abd9db7002efa556ef61906ffadedbbc627d9572f7) |
| **Rail A Atomic Split TX (`Receipt #1`)** | [`81ea13bd69f89e8e173d6e9c7c63eca990d50b0c76b105a006ede2271fa6dbb6`](https://stellar.expert/explorer/testnet/tx/81ea13bd69f89e8e173d6e9c7c63eca990d50b0c76b105a006ede2271fa6dbb6) — 25 XLM split 70/20/10 (`17.5 / 5 / 2.5 XLM`) |
| **Rail B Direct `W...` Deposit TX** | [`006d9b986f00b8aa567dc53f8cea100c4361d1bbb42ea603fa6817a0aed8f66b`](https://stellar.expert/explorer/testnet/tx/006d9b986f00b8aa567dc53f8cea100c4361d1bbb42ea603fa6817a0aed8f66b) — Raw 10 XLM SAC transfer to `W...` (zero memo) |
| **Rail B Attested Settlement TX (`Receipt #2`)** | [`1e22d12cd4ef7729f0f9651195ad99cd07e5275a0c16e3285af1e4413711edb5`](https://stellar.expert/explorer/testnet/tx/1e22d12cd4ef7729f0f9651195ad99cd07e5275a0c16e3285af1e4413711edb5) — Ed25519 verified (with signed `payer`) + 80/20 split (`8 / 2 XLM`) |

---

## Smart Contract Tests & Build

```bash
cargo test                        # 20/20 unit, auth, refund & property invariant tests passing
stellar contract build --optimize # 22.1 KB optimized WASM (Soroban SDK 30.0.0)
npm --prefix apps/web run lint    # TypeScript strict check
.\scripts\deploy-testnet.ps1      # Deploy & initialize your own Testnet instance
```

See [AGENTS.md](./AGENTS.md) for machine-readable run instructions and environment variables.

## Transparency, Scope & Known Limitations

- All smart contract interactions, `W...` addresses, split payouts, and receipts are **100% live on Stellar Testnet** — nothing is mocked.
- **Testnet Configuration:** Frontend network passphrase and Stellar Expert links are currently configured for **Stellar Testnet** (`CDLZFC...` native XLM SAC). The Soroban contract itself is token-agnostic and works with any SEP-41 / SAC token (such as USDC or EURC).
- **Rail B Trust Scope:** Rail A requires zero off-chain trust. Rail B uses a single Ed25519 attestor key with `set_attestor` rotation and `refund_direct_deposit` rescue; a multi-sig/threshold attestor is planned for mainnet deployment.
- **Storage TTL:** Persistent links and receipts extend TTL to ~180 days on write (`3,110,400` ledgers); mainnet production would add a `RestoreFootprint` UI helper for dormant entries older than 6 months.
