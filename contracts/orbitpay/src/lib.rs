#![no_std]

mod errors;
mod split;
mod types;

#[cfg(test)]
mod tests;

use soroban_sdk::{
    contract, contractimpl, token, Address, Bytes, BytesN, Env, MuxedAddress, String, Vec,
};

pub use errors::OrbitError;
use split::{compute_zero_loss_payouts, validate_splits};
pub use types::{
    DataKey, DirectRefundEvent, LinkCancelledEvent, LinkCreatedEvent, LinkMode, LinkPaidEvent,
    LinkStatus, PaymentLink, PaymentRail, PayoutEntry, ProtocolStats, Receipt, SplitRule,
    INSTANCE_TTL_EXTEND_TO, INSTANCE_TTL_THRESHOLD, MAX_TITLE_LEN, PERSISTENT_TTL_EXTEND_TO,
    PERSISTENT_TTL_THRESHOLD, STARTING_MUXED_ID,
};

const ATTESTATION_DOMAIN: &[u8] = b"ORBITPAY_DIRECT_V1";
const REFUND_DOMAIN: &[u8] = b"ORBITPAY_REFUND_V1";

#[contract]
pub struct OrbitPayContract;

#[contractimpl]
impl OrbitPayContract {
    /// One-time initializer configuring the protocol admin and the Ed25519 attestor
    /// public key used to verify external direct `W...` deposits (Rail B).
    pub fn init(env: Env, admin: Address, attestor_pubkey: BytesN<32>) -> Result<(), OrbitError> {
        let instance = env.storage().instance();
        if instance.has(&DataKey::Admin) {
            return Err(OrbitError::AlreadyInitialized);
        }

        instance.set(&DataKey::Admin, &admin);
        instance.set(&DataKey::Attestor, &attestor_pubkey);
        instance.set(&DataKey::NextMuxedId, &STARTING_MUXED_ID);
        instance.set(&DataKey::NextReceiptId, &1u64);
        instance.set(&DataKey::TotalDirectSettlements, &0u64);
        Self::bump_instance(&env);

        Ok(())
    }

    /// Allows admin to rotate the attestor Ed25519 public key without redeploying.
    pub fn set_attestor(env: Env, new_attestor_pubkey: BytesN<32>) -> Result<(), OrbitError> {
        let admin: Address = env
            .storage()
            .instance()
            .get(&DataKey::Admin)
            .ok_or(OrbitError::NotInitialized)?;
        admin.require_auth();

        env.storage()
            .instance()
            .set(&DataKey::Attestor, &new_attestor_pubkey);
        Self::bump_instance(&env);
        Ok(())
    }

    /// Creates a zero-deploy payment link / invoice backed by a deterministic 64-bit
    /// CAP-0084 muxed ID. Clients encode `(contract_id, muxed_id)` into a `W...` address.
    #[allow(clippy::too_many_arguments)]
    pub fn create_link(
        env: Env,
        creator: Address,
        title: String,
        token: Address,
        amount: i128,
        mode: LinkMode,
        splits: Vec<SplitRule>,
        expires_at: u64,
    ) -> Result<u64, OrbitError> {
        Self::ensure_initialized(&env)?;
        creator.require_auth();

        let title_len = title.len();
        if title_len == 0 || title_len > MAX_TITLE_LEN {
            return Err(OrbitError::InvalidTitle);
        }

        match mode {
            LinkMode::SingleInvoice => {
                if amount <= 0 {
                    return Err(OrbitError::InvalidAmount);
                }
            }
            LinkMode::ReusableLink => {
                if amount < 0 {
                    return Err(OrbitError::InvalidAmount);
                }
            }
        }

        let now = env.ledger().timestamp();
        if expires_at != 0 && expires_at <= now {
            return Err(OrbitError::InvalidExpiry);
        }

        validate_splits(&splits)?;

        let instance = env.storage().instance();
        let muxed_id: u64 = instance
            .get(&DataKey::NextMuxedId)
            .unwrap_or(STARTING_MUXED_ID);
        let next_id = muxed_id.checked_add(1).ok_or(OrbitError::MathOverflow)?;
        instance.set(&DataKey::NextMuxedId, &next_id);
        Self::bump_instance(&env);

        let splits_count = splits.len();
        let link = PaymentLink {
            muxed_id,
            creator: creator.clone(),
            title,
            token: token.clone(),
            amount,
            mode,
            status: LinkStatus::Active,
            splits,
            created_at: now,
            expires_at,
            paid_count: 0,
            total_collected: 0,
        };

        let link_key = DataKey::Link(muxed_id);
        env.storage().persistent().set(&link_key, &link);
        Self::bump_persistent(&env, &link_key);

        LinkCreatedEvent {
            muxed_id,
            creator,
            token,
            amount,
            splits_count,
        }
        .publish(&env);

        Ok(muxed_id)
    }

    /// Rail A (Trustless Atomic Checkout):
    /// Accepts a CAP-0084 `W...` MuxedAddress targeting this contract, pulls tokens via
    /// SAC `transfer(payer, to_muxed, amount)` (emitting native `{ amount, to_muxed_id }`),
    /// and atomically distributes funds across all split recipients in the same transaction.
    pub fn pay_muxed(
        env: Env,
        payer: Address,
        to_muxed: MuxedAddress,
        amount: i128,
    ) -> Result<u64, OrbitError> {
        Self::ensure_initialized(&env)?;
        payer.require_auth();

        let self_addr = env.current_contract_address();
        if to_muxed.address() != self_addr {
            return Err(OrbitError::InvalidMuxedTarget);
        }
        let muxed_id = to_muxed.id().ok_or(OrbitError::MissingMuxedId)?;

        let link_key = DataKey::Link(muxed_id);
        let mut link: PaymentLink = env
            .storage()
            .persistent()
            .get(&link_key)
            .ok_or(OrbitError::LinkNotFound)?;

        Self::validate_link_payable(&env, &link, amount)?;

        // Real CAP-0084 SAC transfer targeting the `W...` Muxed Contract Address.
        let token_client = token::Client::new(&env, &link.token);
        token_client.transfer(&payer, &to_muxed, &amount);

        // Compute zero-loss split payouts and transfer atomically from contract to recipients.
        let payouts = compute_zero_loss_payouts(&env, amount, &link.splits)?;
        for payout in payouts.iter() {
            if payout.amount > 0 {
                token_client.transfer(&self_addr, &payout.recipient, &payout.amount);
            }
        }

        let receipt_id = Self::record_payment(
            &env,
            &mut link,
            &link_key,
            Some(payer),
            amount,
            payouts,
            PaymentRail::AtomicCheckout,
            None,
        )?;

        Ok(receipt_id)
    }

    /// Rail B (Direct Memo-less `W...` Deposit Settlement):
    /// Settles funds that were sent directly to a `W...` address from an external wallet
    /// without calling `pay_muxed`. Protected by on-chain Ed25519 attestor verification
    /// over `(domain, contract_id, muxed_id, token, amount, deposit_tx_hash)` and
    /// `deposit_tx_hash` replay protection.
    pub fn settle_direct_deposit(
        env: Env,
        muxed_id: u64,
        amount: i128,
        payer: Option<Address>,
        deposit_tx_hash: BytesN<32>,
        signature: BytesN<64>,
    ) -> Result<u64, OrbitError> {
        Self::ensure_initialized(&env)?;

        let tx_key = DataKey::SettledTx(deposit_tx_hash.clone());
        if env.storage().persistent().has(&tx_key) {
            return Err(OrbitError::TxAlreadySettled);
        }

        let link_key = DataKey::Link(muxed_id);
        let mut link: PaymentLink = env
            .storage()
            .persistent()
            .get(&link_key)
            .ok_or(OrbitError::LinkNotFound)?;

        Self::validate_link_payable(&env, &link, amount)?;

        let attestor: BytesN<32> = env
            .storage()
            .instance()
            .get(&DataKey::Attestor)
            .ok_or(OrbitError::NotInitialized)?;

        let message = Self::build_attestation_message(
            &env,
            &env.current_contract_address(),
            muxed_id,
            &link.token,
            amount,
            &payer,
            &deposit_tx_hash,
        );
        env.crypto().ed25519_verify(&attestor, &message, &signature);

        let self_addr = env.current_contract_address();
        let token_client = token::Client::new(&env, &link.token);
        if token_client.balance(&self_addr) < amount {
            return Err(OrbitError::InsufficientContractBalance);
        }

        let payouts = compute_zero_loss_payouts(&env, amount, &link.splits)?;
        for payout in payouts.iter() {
            if payout.amount > 0 {
                token_client.transfer(&self_addr, &payout.recipient, &payout.amount);
            }
        }

        let receipt_id = Self::record_payment(
            &env,
            &mut link,
            &link_key,
            payer,
            amount,
            payouts,
            PaymentRail::DirectMuxed,
            Some(deposit_tx_hash),
        )?;

        env.storage().persistent().set(&tx_key, &receipt_id);
        Self::bump_persistent(&env, &tx_key);

        let instance = env.storage().instance();
        let direct_count: u64 = instance
            .get(&DataKey::TotalDirectSettlements)
            .unwrap_or(0);
        instance.set(
            &DataKey::TotalDirectSettlements,
            &direct_count
                .checked_add(1)
                .ok_or(OrbitError::MathOverflow)?,
        );
        Self::bump_instance(&env);

        Ok(receipt_id)
    }

    /// Refunds an unclaimed direct `W...` deposit back to its original sender when
    /// the target link is missing, cancelled, expired, or already paid — ensuring
    /// zero funds can ever be permanently trapped in the contract.
    #[allow(clippy::too_many_arguments)]
    pub fn refund_direct_deposit(
        env: Env,
        muxed_id: u64,
        token: Address,
        amount: i128,
        refund_to: Address,
        deposit_tx_hash: BytesN<32>,
        signature: BytesN<64>,
    ) -> Result<(), OrbitError> {
        Self::ensure_initialized(&env)?;
        if amount <= 0 {
            return Err(OrbitError::InvalidAmount);
        }

        let tx_key = DataKey::SettledTx(deposit_tx_hash.clone());
        if env.storage().persistent().has(&tx_key) {
            return Err(OrbitError::TxAlreadySettled);
        }

        // Prevent refunding deposits on active, non-expired links (use settle_direct_deposit instead).
        if let Some(link) = env
            .storage()
            .persistent()
            .get::<DataKey, PaymentLink>(&DataKey::Link(muxed_id))
        {
            let not_expired =
                link.expires_at == 0 || env.ledger().timestamp() <= link.expires_at;
            if link.status == LinkStatus::Active && not_expired {
                return Err(OrbitError::LinkStillActive);
            }
        }

        let attestor: BytesN<32> = env
            .storage()
            .instance()
            .get(&DataKey::Attestor)
            .ok_or(OrbitError::NotInitialized)?;

        let message = Self::build_refund_message(
            &env,
            &env.current_contract_address(),
            muxed_id,
            &token,
            amount,
            &refund_to,
            &deposit_tx_hash,
        );
        env.crypto().ed25519_verify(&attestor, &message, &signature);

        let self_addr = env.current_contract_address();
        let token_client = token::Client::new(&env, &token);
        if token_client.balance(&self_addr) < amount {
            return Err(OrbitError::InsufficientContractBalance);
        }

        token_client.transfer(&self_addr, &refund_to, &amount);

        // Mark tx hash as settled (0 = refunded sentinel) to prevent double-refund or replay.
        env.storage().persistent().set(&tx_key, &0u64);
        Self::bump_persistent(&env, &tx_key);

        DirectRefundEvent {
            muxed_id,
            refund_to,
            token,
            amount,
        }
        .publish(&env);

        Ok(())
    }

    /// Cancels an active payment link. Only callable by its original creator.
    pub fn cancel_link(env: Env, creator: Address, muxed_id: u64) -> Result<(), OrbitError> {
        Self::ensure_initialized(&env)?;
        creator.require_auth();

        let link_key = DataKey::Link(muxed_id);
        let mut link: PaymentLink = env
            .storage()
            .persistent()
            .get(&link_key)
            .ok_or(OrbitError::LinkNotFound)?;

        if link.creator != creator {
            return Err(OrbitError::Unauthorized);
        }
        if link.status != LinkStatus::Active {
            return Err(OrbitError::LinkNotActive);
        }

        link.status = LinkStatus::Cancelled;
        env.storage().persistent().set(&link_key, &link);
        Self::bump_persistent(&env, &link_key);

        LinkCancelledEvent { muxed_id, creator }.publish(&env);
        Ok(())
    }

    /// View: fetch a single payment link by its CAP-0084 `muxed_id`.
    pub fn get_link(env: Env, muxed_id: u64) -> Result<PaymentLink, OrbitError> {
        env.storage()
            .persistent()
            .get(&DataKey::Link(muxed_id))
            .ok_or(OrbitError::LinkNotFound)
    }

    /// View: fetch a single immutable receipt by its ID.
    pub fn get_receipt(env: Env, receipt_id: u64) -> Result<Receipt, OrbitError> {
        env.storage()
            .persistent()
            .get(&DataKey::Receipt(receipt_id))
            .ok_or(OrbitError::ReceiptNotFound)
    }

    /// View: list receipt IDs associated with a payment link.
    pub fn get_link_receipts(env: Env, muxed_id: u64) -> Vec<u64> {
        env.storage()
            .persistent()
            .get(&DataKey::LinkReceipts(muxed_id))
            .unwrap_or_else(|| Vec::new(&env))
    }

    /// View: returns up to `limit` most recently created links (max 50) for explorer feeds.
    pub fn get_recent_links(env: Env, limit: u32) -> Vec<PaymentLink> {
        let capped = if limit > 50 { 50 } else { limit };
        let mut out = Vec::<PaymentLink>::new(&env);
        let next_id: u64 = env
            .storage()
            .instance()
            .get(&DataKey::NextMuxedId)
            .unwrap_or(STARTING_MUXED_ID);

        let mut id = next_id;
        while id > STARTING_MUXED_ID && out.len() < capped {
            id -= 1;
            if let Some(link) = env
                .storage()
                .persistent()
                .get::<DataKey, PaymentLink>(&DataKey::Link(id))
            {
                out.push_back(link);
            }
        }
        out
    }

    /// View: returns up to `limit` most recent receipts (max 50).
    pub fn get_recent_receipts(env: Env, limit: u32) -> Vec<Receipt> {
        let capped = if limit > 50 { 50 } else { limit };
        let mut out = Vec::<Receipt>::new(&env);
        let next_receipt: u64 = env
            .storage()
            .instance()
            .get(&DataKey::NextReceiptId)
            .unwrap_or(1);

        let mut id = next_receipt;
        while id > 1 && out.len() < capped {
            id -= 1;
            if let Some(receipt) = env
                .storage()
                .persistent()
                .get::<DataKey, Receipt>(&DataKey::Receipt(id))
            {
                out.push_back(receipt);
            }
        }
        out
    }

    /// View: check whether a direct deposit TX hash has already been settled.
    pub fn is_tx_settled(env: Env, deposit_tx_hash: BytesN<32>) -> bool {
        env.storage()
            .persistent()
            .has(&DataKey::SettledTx(deposit_tx_hash))
    }

    /// View: global protocol telemetry counters.
    pub fn get_stats(env: Env) -> ProtocolStats {
        let instance = env.storage().instance();
        let next_muxed_id: u64 = instance
            .get(&DataKey::NextMuxedId)
            .unwrap_or(STARTING_MUXED_ID);
        let next_receipt_id: u64 = instance.get(&DataKey::NextReceiptId).unwrap_or(1);
        let total_direct_settlements: u64 = instance
            .get(&DataKey::TotalDirectSettlements)
            .unwrap_or(0);

        ProtocolStats {
            total_links: next_muxed_id.saturating_sub(STARTING_MUXED_ID),
            total_receipts: next_receipt_id.saturating_sub(1),
            total_direct_settlements,
            next_muxed_id,
        }
    }

    /// Pure helper exposed so off-chain attestors and tests can verify exact canonical bytes.
    pub fn build_attestation_message(
        env: &Env,
        contract_addr: &Address,
        muxed_id: u64,
        token: &Address,
        amount: i128,
        payer: &Option<Address>,
        deposit_tx_hash: &BytesN<32>,
    ) -> Bytes {
        let mut msg = Bytes::from_slice(env, ATTESTATION_DOMAIN);
        Self::append_address_ascii(env, &mut msg, contract_addr);
        msg.append(&Bytes::from_slice(env, &muxed_id.to_be_bytes()));
        Self::append_address_ascii(env, &mut msg, token);
        msg.append(&Bytes::from_slice(env, &amount.to_be_bytes()));
        match payer {
            Some(p) => {
                msg.append(&Bytes::from_slice(env, &[1u8]));
                Self::append_address_ascii(env, &mut msg, p);
            }
            None => {
                msg.append(&Bytes::from_slice(env, &[0u8]));
            }
        }
        msg.append(&Bytes::from_slice(env, &deposit_tx_hash.to_array()));
        msg
    }

    /// Pure helper for Rail B stuck-fund refund attestation canonical bytes.
    pub fn build_refund_message(
        env: &Env,
        contract_addr: &Address,
        muxed_id: u64,
        token: &Address,
        amount: i128,
        refund_to: &Address,
        deposit_tx_hash: &BytesN<32>,
    ) -> Bytes {
        let mut msg = Bytes::from_slice(env, REFUND_DOMAIN);
        Self::append_address_ascii(env, &mut msg, contract_addr);
        msg.append(&Bytes::from_slice(env, &muxed_id.to_be_bytes()));
        Self::append_address_ascii(env, &mut msg, token);
        msg.append(&Bytes::from_slice(env, &amount.to_be_bytes()));
        Self::append_address_ascii(env, &mut msg, refund_to);
        msg.append(&Bytes::from_slice(env, &deposit_tx_hash.to_array()));
        msg
    }

    fn append_address_ascii(env: &Env, msg: &mut Bytes, addr: &Address) {
        let s = addr.to_string();
        let len = s.len() as usize;
        let mut buf = [0u8; 64];
        s.copy_into_slice(&mut buf[..len]);
        msg.append(&Bytes::from_slice(env, &buf[..len]));
    }

    fn ensure_initialized(env: &Env) -> Result<(), OrbitError> {
        if !env.storage().instance().has(&DataKey::Admin) {
            return Err(OrbitError::NotInitialized);
        }
        Ok(())
    }

    fn validate_link_payable(
        env: &Env,
        link: &PaymentLink,
        amount: i128,
    ) -> Result<(), OrbitError> {
        if link.status != LinkStatus::Active {
            return Err(OrbitError::LinkNotActive);
        }
        if link.expires_at != 0 && env.ledger().timestamp() > link.expires_at {
            return Err(OrbitError::LinkExpired);
        }
        if amount <= 0 {
            return Err(OrbitError::InvalidAmount);
        }
        if link.amount > 0 && amount != link.amount {
            return Err(OrbitError::AmountMismatch);
        }
        Ok(())
    }

    #[allow(clippy::too_many_arguments)]
    fn record_payment(
        env: &Env,
        link: &mut PaymentLink,
        link_key: &DataKey,
        payer: Option<Address>,
        amount: i128,
        payouts: Vec<PayoutEntry>,
        rail: PaymentRail,
        external_tx_hash: Option<BytesN<32>>,
    ) -> Result<u64, OrbitError> {
        let instance = env.storage().instance();
        let receipt_id: u64 = instance.get(&DataKey::NextReceiptId).unwrap_or(1);
        let next_receipt_id = receipt_id.checked_add(1).ok_or(OrbitError::MathOverflow)?;
        instance.set(&DataKey::NextReceiptId, &next_receipt_id);
        Self::bump_instance(env);

        link.paid_count = link
            .paid_count
            .checked_add(1)
            .ok_or(OrbitError::MathOverflow)?;
        link.total_collected = link
            .total_collected
            .checked_add(amount)
            .ok_or(OrbitError::MathOverflow)?;
        if link.mode == LinkMode::SingleInvoice {
            link.status = LinkStatus::Paid;
        }
        env.storage().persistent().set(link_key, link);
        Self::bump_persistent(env, link_key);

        let receipt = Receipt {
            receipt_id,
            muxed_id: link.muxed_id,
            payer,
            token: link.token.clone(),
            total_amount: amount,
            payouts,
            rail: rail.clone(),
            timestamp: env.ledger().timestamp(),
            external_tx_hash,
        };
        let receipt_key = DataKey::Receipt(receipt_id);
        env.storage().persistent().set(&receipt_key, &receipt);
        Self::bump_persistent(env, &receipt_key);

        let list_key = DataKey::LinkReceipts(link.muxed_id);
        let mut receipt_ids: Vec<u64> = env
            .storage()
            .persistent()
            .get(&list_key)
            .unwrap_or_else(|| Vec::new(env));
        receipt_ids.push_back(receipt_id);
        env.storage().persistent().set(&list_key, &receipt_ids);
        Self::bump_persistent(env, &list_key);

        LinkPaidEvent {
            muxed_id: link.muxed_id,
            receipt_id,
            token: link.token.clone(),
            total_amount: amount,
            rail,
        }
        .publish(env);

        Ok(receipt_id)
    }

    fn bump_instance(env: &Env) {
        env.storage()
            .instance()
            .extend_ttl(INSTANCE_TTL_THRESHOLD, INSTANCE_TTL_EXTEND_TO);
    }

    fn bump_persistent(env: &Env, key: &DataKey) {
        env.storage()
            .persistent()
            .extend_ttl(key, PERSISTENT_TTL_THRESHOLD, PERSISTENT_TTL_EXTEND_TO);
    }
}
