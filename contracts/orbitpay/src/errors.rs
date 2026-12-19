use soroban_sdk::contracterror;

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum OrbitError {
    AlreadyInitialized = 1,
    NotInitialized = 2,
    InvalidTitle = 3,
    InvalidAmount = 4,
    InvalidSplitsCount = 5,
    InvalidSplitBps = 6,
    SplitSumMismatch = 7,
    InvalidSplitLabel = 8,
    LinkNotFound = 9,
    LinkNotActive = 10,
    LinkExpired = 11,
    AmountMismatch = 12,
    InvalidMuxedTarget = 13,
    MissingMuxedId = 14,
    Unauthorized = 15,
    TxAlreadySettled = 16,
    InsufficientContractBalance = 17,
    MathOverflow = 18,
    ReceiptNotFound = 19,
    InvalidExpiry = 20,
    LinkStillActive = 21,
}
