param(
  [string]$Identity = "orbitpay-admin"
)

$ErrorActionPreference = "Stop"

Write-Host "==> Building optimized Soroban WASM (Protocol 30 / SDK 30.0.0)..." -ForegroundColor Cyan
stellar contract build --optimize

Write-Host "==> Ensuring funded Testnet identity '$Identity'..." -ForegroundColor Cyan
stellar keys generate $Identity --network testnet --fund --overwrite
$adminAddr = (stellar keys address $Identity).Trim()
$xlmSac = (stellar contract id asset --asset native --network testnet).Trim()

Write-Host "==> Generating Ed25519 attestor keypair for Rail B direct deposit verification..." -ForegroundColor Cyan
$attJson = node -e "const c = require('crypto'); const { publicKey, privateKey } = c.generateKeyPairSync('ed25519'); console.log(JSON.stringify({ pubHex: publicKey.export({ type: 'spki', format: 'der' }).subarray(-32).toString('hex'), privHex: privateKey.export({ type: 'pkcs8', format: 'der' }).subarray(-32).toString('hex') }));"
$att = $attJson | ConvertFrom-Json

Write-Host "==> Deploying OrbitPay to Stellar Testnet..." -ForegroundColor Cyan
$contractId = (stellar contract deploy --wasm target/wasm32v1-none/release/orbitpay.wasm --source $Identity --network testnet).Trim()

Write-Host "==> Initializing OrbitPay contract ($contractId)..." -ForegroundColor Cyan
stellar contract invoke --id $contractId --source $Identity --network testnet -- init --admin $adminAddr --attestor_pubkey $att.pubHex

Write-Host ""
Write-Host "Deployment complete!" -ForegroundColor Green
Write-Host "  NEXT_PUBLIC_ORBITPAY_CONTRACT_ID=$contractId"
Write-Host "  NEXT_PUBLIC_XLM_SAC_ID=$xlmSac"
Write-Host "  ATTESTOR_PUBKEY=$($att.pubHex)"
Write-Host "  Add ORBITPAY_ATTESTOR_SECRET_HEX=$($att.privHex) to apps/web/.env.local (never commit secrets)."
