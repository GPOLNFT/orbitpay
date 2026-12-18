use soroban_sdk::{contractevent, contracttype, Address, BytesN, String, Vec};

pub const BPS_DENOMINATOR: u32 = 10_000;
pub const MAX_SPLITS: u32 = 8;
pub const MAX_TITLE_LEN: u32 = 64;
pub const MAX_LABEL_LEN: u32 = 32;
pub const STARTING_MUXED_ID: u64 = 100_001;

/// Persistent storage TTL settings (~180 days at ~5s ledger close).
pub const PERSISTENT_TTL_THRESHOLD: u32 = 518_400;
pub const PERSISTENT_TTL_EXTEND_TO: u32 = 3_110_400;
pub const INSTANCE_TTL_THRESHOLD: u32 = 518_400;
pub const INSTANCE_TTL_EXTEND_TO: u32 = 3_110_400;

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum LinkMode {
    SingleInvoice = 0,
    ReusableLink = 1,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum LinkStatus {
    Active = 0,
    Paid = 1,
    Cancelled = 2,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum PaymentRail {
    AtomicCheckout = 0,
    DirectMuxed = 1,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct SplitRule {
    pub recipient: Address,
    pub bps: u32,
    pub label: String,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct PayoutEntry {
    pub recipient: Address,
    pub amount: i128,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct PaymentLink {
    pub muxed_id: u64,
    pub creator: Address,
    pub title: String,
    pub token: Address,
    /// Fixed amount in stroops. `0` means open/custom amount (only valid for `ReusableLink`).
    pub amount: i128,
    pub mode: LinkMode,
    pub status: LinkStatus,
    pub splits: Vec<SplitRule>,
    pub created_at: u64,
    /// Unix timestamp in seconds. `0` means no expiry.
    pub expires_at: u64,
    pub paid_count: u32,
    pub total_collected: i128,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Receipt {
    pub receipt_id: u64,
    pub muxed_id: u64,
    pub payer: Option<Address>,
    pub token: Address,
    pub total_amount: i128,
    pub payouts: Vec<PayoutEntry>,
    pub rail: PaymentRail,
    pub timestamp: u64,
    pub external_tx_hash: Option<BytesN<32>>,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct ProtocolStats {
    pub total_links: u64,
    pub total_receipts: u64,
    pub total_direct_settlements: u64,
    pub next_muxed_id: u64,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum DataKey {
    Admin,
    Attestor,
    NextMuxedId,
    NextReceiptId,
    TotalDirectSettlements,
    Link(u64),
    Receipt(u64),
    LinkReceipts(u64),
    SettledTx(BytesN<32>),
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct LinkCreatedEvent {
    #[topic]
    pub muxed_id: u64,
    #[topic]
    pub creator: Address,
    pub token: Address,
    pub amount: i128,
    pub splits_count: u32,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct LinkPaidEvent {
    #[topic]
    pub muxed_id: u64,
    #[topic]
    pub receipt_id: u64,
    pub token: Address,
    pub total_amount: i128,
    pub rail: PaymentRail,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct LinkCancelledEvent {
    #[topic]
    pub muxed_id: u64,
    #[topic]
    pub creator: Address,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct DirectRefundEvent {
    #[topic]
    pub muxed_id: u64,
    #[topic]
    pub refund_to: Address,
    pub token: Address,
    pub amount: i128,
}
