# AGENTS.md — OrbitPay Quick Run & Verification Guide

This file provides concise, deterministic commands for judges, automated evaluators, and developers to build, test, and run **OrbitPay** on Stellar Protocol 30 (Testnet).

## Prerequisites

- **Node.js** `22.12+` (tested on `v26.14.0`) and `npm`
- **Rust** (`stable`) with `wasm32v1-none` target *(only required to rebuild/test the Soroban contract)*
- **Stellar CLI** `30.0.1` *(only required to deploy a new contract instance)*

## One-Command Demo Startup (Web App)

The web app connects directly to the live **Stellar Testnet** contract (`CD5MQNCPI65XUX6IYV6ZABMWMDMIO6XPRZRWPFIJA7WRUHRRAAMHVCDT`) using public Testnet RPC (`https://soroban-testnet.stellar.org`).

```bash
cd apps/web
cp .env.example .env.local   # On Windows PowerShell: Copy-Item .env.example .env.local
npm install
npm run dev
```

Open **http://localhost:3000**.

> **Zero-Extension Testing:** Click **Connect Wallet → Instant Testnet Wallet (1-Click)** to generate a browser Testnet keypair auto-funded with 10,000 XLM via Stellar Friendbot. You can immediately create new `W...` payment links (`/create`) and execute live atomic CAP-0084 split payments (`/pay/100001`).

## Smart Contract Verification Commands

Run all 14 unit & security tests (zero-loss stroop arithmetic, CAP-0084 `MuxedAddress` validation, Ed25519 attestation & replay protection):

```bash
cargo test
```

Build the optimized Soroban WASM (`soroban-sdk 30.0.0`):

```bash
stellar contract build --optimize
```

## Environment Variables (`apps/web/.env.local`)

| Variable | Required | Description |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_STELLAR_NETWORK` | Yes | `TESTNET` |
| `NEXT_PUBLIC_STELLAR_RPC_URL` | Yes | `https://soroban-testnet.stellar.org` |
| `NEXT_PUBLIC_STELLAR_HORIZON_URL` | Yes | `https://horizon-testnet.stellar.org` |
| `NEXT_PUBLIC_ORBITPAY_CONTRACT_ID` | Yes | Deployed Testnet contract ID (`CD5MQNCPI65XUX6IYV6ZABMWMDMIO6XPRZRWPFIJA7WRUHRRAAMHVCDT`) |
| `NEXT_PUBLIC_XLM_SAC_ID` | Yes | Testnet native XLM SAC (`CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`) |
| `ORBITPAY_ATTESTOR_SECRET_HEX` | Optional (Rail B only) | 64-char hex Ed25519 seed matching the contract's on-chain `attestor_pubkey`. Required only if self-hosting the Rail B `/api/attest-deposit` endpoint. |

## Key Routes to Inspect

- `/` — Overview, Protocol 30 CAP-0084 comparison, live Testnet telemetry & active payment links
- `/create` — 2-column Zero-Deploy `W...` Split-Link & Invoice Studio
- `/pay/100001` — Live hosted checkout with **Rail A** (trustless atomic `pay_muxed`) and **Rail B** (direct raw SAC transfer to `W...` + RPC event scanner + Ed25519 attestation)
- `/inspector` — Live `W...` StrKey byte-level decoder & encoder + on-chain link lookup
- `/explore` — Live on-chain proof table of all links and settled receipts
