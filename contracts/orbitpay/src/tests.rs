#![cfg(test)]

use ed25519_dalek::{Signer, SigningKey};
use soroban_sdk::{
    testutils::{Address as _, Ledger, MuxedAddress as _},
    token, vec, Address, BytesN, Env, MuxedAddress, String, Vec,
};

use crate::{
    LinkMode, LinkStatus, OrbitError, OrbitPayContract, OrbitPayContractClient, PaymentRail,
    SplitRule, STARTING_MUXED_ID,
};

struct TestHarness<'a> {
    env: Env,
    contract_id: Address,
    client: OrbitPayContractClient<'a>,
    admin: Address,
    token_id: Address,
    token_client: token::Client<'a>,
    token_admin: token::StellarAssetClient<'a>,
    attestor_signing_key: SigningKey,
}

fn setup() -> TestHarness<'static> {
    let env = Env::default();
    env.mock_all_auths();
    env.ledger().with_mut(|li| {
        li.timestamp = 1_765_700_000;
    });

    let contract_id = env.register(OrbitPayContract, ());
    let client = OrbitPayContractClient::new(&env, &contract_id);

    let admin = Address::generate(&env);
    let token_issuer = Address::generate(&env);
    let sac = env.register_stellar_asset_contract_v2(token_issuer.clone());
    let token_id = sac.address();
    let token_client = token::Client::new(&env, &token_id);
    let token_admin = token::StellarAssetClient::new(&env, &token_id);

    let attestor_seed = [42u8; 32];
    let attestor_signing_key = SigningKey::from_bytes(&attestor_seed);
    let attestor_pub_bytes = attestor_signing_key.verifying_key().to_bytes();
    let attestor_pubkey = BytesN::from_array(&env, &attestor_pub_bytes);

    client.init(&admin, &attestor_pubkey);

    // Leak env references for clean test harness ergonomics in unit tests.
    let client: OrbitPayContractClient<'static> = unsafe { core::mem::transmute(client) };
    let token_client: token::Client<'static> = unsafe { core::mem::transmute(token_client) };
    let token_admin: token::StellarAssetClient<'static> =
        unsafe { core::mem::transmute(token_admin) };

    TestHarness {
        env,
        contract_id,
        client,
        admin,
        token_id,
        token_client,
        token_admin,
        attestor_signing_key,
    }
}

fn make_splits(
    env: &Env,
    entries: &[(&Address, u32, &str)],
) -> Vec<SplitRule> {
    let mut splits = Vec::new(env);
    for (addr, bps, label) in entries {
        splits.push_back(SplitRule {
            recipient: (*addr).clone(),
            bps: *bps,
            label: String::from_str(env, label),
        });
    }
    splits
}

fn sign_direct_deposit(
    h: &TestHarness,
    muxed_id: u64,
    amount: i128,
    payer: &Option<Address>,
    deposit_tx_hash: &BytesN<32>,
) -> BytesN<64> {
    let msg = OrbitPayContract::build_attestation_message(
        &h.env,
        &h.contract_id,
        muxed_id,
        &h.token_id,
        amount,
        payer,
        deposit_tx_hash,
    );
    let len = msg.len() as usize;
    let mut raw = alloc_vec_bytes(len);
    msg.copy_into_slice(&mut raw);
    let sig = h.attestor_signing_key.sign(&raw);
    BytesN::from_array(&h.env, &sig.to_bytes())
}

fn sign_refund(
    h: &TestHarness,
    muxed_id: u64,
    amount: i128,
    refund_to: &Address,
    deposit_tx_hash: &BytesN<32>,
) -> BytesN<64> {
    let msg = OrbitPayContract::build_refund_message(
        &h.env,
        &h.contract_id,
        muxed_id,
        &h.token_id,
        amount,
        refund_to,
        deposit_tx_hash,
    );
    let len = msg.len() as usize;
    let mut raw = alloc_vec_bytes(len);
    msg.copy_into_slice(&mut raw);
    let sig = h.attestor_signing_key.sign(&raw);
    BytesN::from_array(&h.env, &sig.to_bytes())
}

extern crate alloc;
fn alloc_vec_bytes(len: usize) -> alloc::vec::Vec<u8> {
    alloc::vec![0u8; len]
}

#[test]
fn test_init_prevents_reinitialization() {
    let h = setup();
    let other_pub = BytesN::from_array(&h.env, &[9u8; 32]);
    let res = h.client.try_init(&h.admin, &other_pub);
    assert_eq!(res, Err(Ok(OrbitError::AlreadyInitialized)));
}

#[test]
fn test_create_link_and_protocol_stats() {
    let h = setup();
    let creator = Address::generate(&h.env);
    let r1 = Address::generate(&h.env);
    let r2 = Address::generate(&h.env);

    let splits = make_splits(&h.env, &[(&r1, 8000, "Merchant"), (&r2, 2000, "Tax Vault")]);

    let muxed_id = h.client.create_link(
        &creator,
        &String::from_str(&h.env, "Brand Identity Invoice #42"),
        &h.token_id,
        &500_0000000i128,
        &LinkMode::SingleInvoice,
        &splits,
        &0u64,
    );
    assert_eq!(muxed_id, STARTING_MUXED_ID);

    let link = h.client.get_link(&muxed_id);
    assert_eq!(link.status, LinkStatus::Active);
    assert_eq!(link.splits.len(), 2);
    assert_eq!(link.paid_count, 0);

    let stats = h.client.get_stats();
    assert_eq!(stats.total_links, 1);
    assert_eq!(stats.total_receipts, 0);
    assert_eq!(stats.next_muxed_id, STARTING_MUXED_ID + 1);
}

#[test]
fn test_atomic_checkout_with_cap84_muxed_contract_address() {
    let h = setup();
    let creator = Address::generate(&h.env);
    let payer = Address::generate(&h.env);
    let r1 = Address::generate(&h.env);
    let r2 = Address::generate(&h.env);
    let r3 = Address::generate(&h.env);

    h.token_admin.mint(&payer, &1_000_0000000i128);

    let splits = make_splits(
        &h.env,
        &[
            (&r1, 7000, "Agency"),
            (&r2, 2000, "Designer"),
            (&r3, 1000, "Reserve"),
        ],
    );

    let muxed_id = h.client.create_link(
        &creator,
        &String::from_str(&h.env, "Web3 Design Sprint"),
        &h.token_id,
        &250_0000000i128,
        &LinkMode::SingleInvoice,
        &splits,
        &0u64,
    );

    // Construct real CAP-0084 Muxed Contract Address (W...) for (contract_id, muxed_id)
    let w_address = MuxedAddress::new(h.contract_id.clone(), muxed_id);
    assert_eq!(w_address.address(), h.contract_id);
    assert_eq!(w_address.id(), Some(muxed_id));

    let receipt_id = h.client.pay_muxed(&payer, &w_address, &250_0000000i128);
    assert_eq!(receipt_id, 1);

    // Verify exact split balances & zero trapped dust
    assert_eq!(h.token_client.balance(&r1), 175_0000000i128);
    assert_eq!(h.token_client.balance(&r2), 50_0000000i128);
    assert_eq!(h.token_client.balance(&r3), 25_0000000i128);
    assert_eq!(h.token_client.balance(&h.contract_id), 0);
    assert_eq!(h.token_client.balance(&payer), 750_0000000i128);

    // Single invoice is now marked Paid
    let link = h.client.get_link(&muxed_id);
    assert_eq!(link.status, LinkStatus::Paid);
    assert_eq!(link.paid_count, 1);
    assert_eq!(link.total_collected, 250_0000000i128);

    // Receipt matches
    let receipt = h.client.get_receipt(&receipt_id);
    assert_eq!(receipt.muxed_id, muxed_id);
    assert_eq!(receipt.rail, PaymentRail::AtomicCheckout);
    assert_eq!(receipt.payer, Some(payer));
    assert_eq!(receipt.payouts.len(), 3);
}

#[test]
fn test_zero_loss_stroop_rounding_odd_amounts() {
    let h = setup();
    let creator = Address::generate(&h.env);
    let payer = Address::generate(&h.env);
    let r1 = Address::generate(&h.env);
    let r2 = Address::generate(&h.env);
    let r3 = Address::generate(&h.env);

    h.token_admin.mint(&payer, &1_000i128);

    let splits = make_splits(
        &h.env,
        &[
            (&r1, 3334, "Lead"),
            (&r2, 3333, "Dev"),
            (&r3, 3333, "Ops"),
        ],
    );

    let muxed_id = h.client.create_link(
        &creator,
        &String::from_str(&h.env, "Micro Split Test"),
        &h.token_id,
        &0i128,
        &LinkMode::ReusableLink,
        &splits,
        &0u64,
    );

    let w_address = MuxedAddress::new(h.contract_id.clone(), muxed_id);

    // Pay 100 stroops: floor shares = 33, 33, 33 => remainder 1 stroop goes to r1 (34)
    h.client.pay_muxed(&payer, &w_address, &100i128);
    assert_eq!(h.token_client.balance(&r1), 34);
    assert_eq!(h.token_client.balance(&r2), 33);
    assert_eq!(h.token_client.balance(&r3), 33);
    assert_eq!(h.token_client.balance(&h.contract_id), 0);

    // Pay 1 single stroop: floor shares = 0, 0, 0 => remainder 1 goes to r1, ZERO trapped!
    h.client.pay_muxed(&payer, &w_address, &1i128);
    assert_eq!(h.token_client.balance(&r1), 35);
    assert_eq!(h.token_client.balance(&r2), 33);
    assert_eq!(h.token_client.balance(&r3), 33);
    assert_eq!(h.token_client.balance(&h.contract_id), 0);
}

#[test]
fn test_rejects_plain_address_and_wrong_contract_muxed() {
    let h = setup();
    let creator = Address::generate(&h.env);
    let payer = Address::generate(&h.env);
    let r1 = Address::generate(&h.env);
    h.token_admin.mint(&payer, &500i128);

    let splits = make_splits(&h.env, &[(&r1, 10_000, "Solo")]);
    let muxed_id = h.client.create_link(
        &creator,
        &String::from_str(&h.env, "Invoice"),
        &h.token_id,
        &100i128,
        &LinkMode::SingleInvoice,
        &splits,
        &0u64,
    );

    // Plain non-muxed contract address must fail with MissingMuxedId
    let plain_target = MuxedAddress::from(h.contract_id.clone());
    assert_eq!(
        h.client.try_pay_muxed(&payer, &plain_target, &100i128),
        Err(Ok(OrbitError::MissingMuxedId))
    );

    // Muxed address pointing to a DIFFERENT contract must fail with InvalidMuxedTarget
    let other_contract = h.env.register(OrbitPayContract, ());
    let wrong_w = MuxedAddress::new(other_contract, muxed_id);
    assert_eq!(
        h.client.try_pay_muxed(&payer, &wrong_w, &100i128),
        Err(Ok(OrbitError::InvalidMuxedTarget))
    );
}

#[test]
fn test_single_invoice_rejects_double_payment_and_amount_mismatch() {
    let h = setup();
    let creator = Address::generate(&h.env);
    let payer = Address::generate(&h.env);
    let r1 = Address::generate(&h.env);
    h.token_admin.mint(&payer, &500i128);

    let splits = make_splits(&h.env, &[(&r1, 10_000, "Owner")]);
    let muxed_id = h.client.create_link(
        &creator,
        &String::from_str(&h.env, "Single Invoice"),
        &h.token_id,
        &100i128,
        &LinkMode::SingleInvoice,
        &splits,
        &0u64,
    );
    let w_address = MuxedAddress::new(h.contract_id.clone(), muxed_id);

    // Wrong amount rejected
    assert_eq!(
        h.client.try_pay_muxed(&payer, &w_address, &99i128),
        Err(Ok(OrbitError::AmountMismatch))
    );

    // Exact amount succeeds
    h.client.pay_muxed(&payer, &w_address, &100i128);

    // Second payment rejected because SingleInvoice is now Paid
    assert_eq!(
        h.client.try_pay_muxed(&payer, &w_address, &100i128),
        Err(Ok(OrbitError::LinkNotActive))
    );
}

#[test]
fn test_reusable_link_multiple_payments() {
    let h = setup();
    let creator = Address::generate(&h.env);
    let payer1 = Address::generate(&h.env);
    let payer2 = Address::generate(&h.env);
    let r1 = Address::generate(&h.env);
    let r2 = Address::generate(&h.env);
    h.token_admin.mint(&payer1, &200i128);
    h.token_admin.mint(&payer2, &300i128);

    let splits = make_splits(&h.env, &[(&r1, 5000, "A"), (&r2, 5000, "B")]);
    let muxed_id = h.client.create_link(
        &creator,
        &String::from_str(&h.env, "Community Tip Jar"),
        &h.token_id,
        &0i128,
        &LinkMode::ReusableLink,
        &splits,
        &0u64,
    );
    let w_address = MuxedAddress::new(h.contract_id.clone(), muxed_id);

    h.client.pay_muxed(&payer1, &w_address, &200i128);
    h.client.pay_muxed(&payer2, &w_address, &300i128);

    let link = h.client.get_link(&muxed_id);
    assert_eq!(link.status, LinkStatus::Active);
    assert_eq!(link.paid_count, 2);
    assert_eq!(link.total_collected, 500i128);
    assert_eq!(h.client.get_link_receipts(&muxed_id).len(), 2);
    assert_eq!(h.token_client.balance(&r1), 250);
    assert_eq!(h.token_client.balance(&r2), 250);
}

#[test]
fn test_expired_link_rejected() {
    let h = setup();
    let creator = Address::generate(&h.env);
    let payer = Address::generate(&h.env);
    let r1 = Address::generate(&h.env);
    h.token_admin.mint(&payer, &500i128);

    let now = h.env.ledger().timestamp();
    let splits = make_splits(&h.env, &[(&r1, 10_000, "Merchant")]);
    let muxed_id = h.client.create_link(
        &creator,
        &String::from_str(&h.env, "Flash Sale"),
        &h.token_id,
        &100i128,
        &LinkMode::SingleInvoice,
        &splits,
        &(now + 60),
    );

    // Advance ledger past expiry
    h.env.ledger().with_mut(|li| {
        li.timestamp = now + 61;
    });

    let w_address = MuxedAddress::new(h.contract_id.clone(), muxed_id);
    assert_eq!(
        h.client.try_pay_muxed(&payer, &w_address, &100i128),
        Err(Ok(OrbitError::LinkExpired))
    );
}

#[test]
fn test_invalid_splits_rejected() {
    let h = setup();
    let creator = Address::generate(&h.env);
    let r1 = Address::generate(&h.env);
    let r2 = Address::generate(&h.env);

    // Empty splits
    let empty: Vec<SplitRule> = vec![&h.env];
    assert_eq!(
        h.client.try_create_link(
            &creator,
            &String::from_str(&h.env, "Bad"),
            &h.token_id,
            &100i128,
            &LinkMode::SingleInvoice,
            &empty,
            &0u64,
        ),
        Err(Ok(OrbitError::InvalidSplitsCount))
    );

    // Sum != 10_000
    let bad_sum = make_splits(&h.env, &[(&r1, 6000, "A"), (&r2, 3000, "B")]);
    assert_eq!(
        h.client.try_create_link(
            &creator,
            &String::from_str(&h.env, "Bad Sum"),
            &h.token_id,
            &100i128,
            &LinkMode::SingleInvoice,
            &bad_sum,
            &0u64,
        ),
        Err(Ok(OrbitError::SplitSumMismatch))
    );

    // Zero bps
    let zero_bps = make_splits(&h.env, &[(&r1, 10_000, "A"), (&r2, 0, "Zero")]);
    assert_eq!(
        h.client.try_create_link(
            &creator,
            &String::from_str(&h.env, "Zero BPS"),
            &h.token_id,
            &100i128,
            &LinkMode::SingleInvoice,
            &zero_bps,
            &0u64,
        ),
        Err(Ok(OrbitError::InvalidSplitBps))
    );
}

#[test]
fn test_cancel_link_authorization() {
    let h = setup();
    let creator = Address::generate(&h.env);
    let intruder = Address::generate(&h.env);
    let r1 = Address::generate(&h.env);

    let splits = make_splits(&h.env, &[(&r1, 10_000, "Merchant")]);
    let muxed_id = h.client.create_link(
        &creator,
        &String::from_str(&h.env, "Cancelable"),
        &h.token_id,
        &100i128,
        &LinkMode::SingleInvoice,
        &splits,
        &0u64,
    );

    assert_eq!(
        h.client.try_cancel_link(&intruder, &muxed_id),
        Err(Ok(OrbitError::Unauthorized))
    );

    h.client.cancel_link(&creator, &muxed_id);
    assert_eq!(h.client.get_link(&muxed_id).status, LinkStatus::Cancelled);
}

#[test]
fn test_rail_b_direct_muxed_deposit_settlement_and_replay_protection() {
    let h = setup();
    let creator = Address::generate(&h.env);
    let external_payer = Address::generate(&h.env);
    let r1 = Address::generate(&h.env);
    let r2 = Address::generate(&h.env);
    h.token_admin.mint(&external_payer, &400i128);

    let splits = make_splits(&h.env, &[(&r1, 7500, "Merchant"), (&r2, 2500, "Partner")]);
    let muxed_id = h.client.create_link(
        &creator,
        &String::from_str(&h.env, "Direct W-Deposit Invoice"),
        &h.token_id,
        &400i128,
        &LinkMode::SingleInvoice,
        &splits,
        &0u64,
    );

    // Simulate external wallet sending directly to W... via SAC transfer (NO MEMO, NO contract call!)
    let w_address = MuxedAddress::new(h.contract_id.clone(), muxed_id);
    h.token_client
        .transfer(&external_payer, &w_address, &400i128);
    assert_eq!(h.token_client.balance(&h.contract_id), 400i128);

    let tx_hash = BytesN::from_array(&h.env, &[0xABu8; 32]);
    let payer_opt = Some(external_payer.clone());
    let sig = sign_direct_deposit(&h, muxed_id, 400i128, &payer_opt, &tx_hash);

    let receipt_id = h.client.settle_direct_deposit(
        &muxed_id,
        &400i128,
        &payer_opt,
        &tx_hash,
        &sig,
    );
    assert_eq!(receipt_id, 1);
    assert!(h.client.is_tx_settled(&tx_hash));
    assert_eq!(h.token_client.balance(&r1), 300i128);
    assert_eq!(h.token_client.balance(&r2), 100i128);
    assert_eq!(h.token_client.balance(&h.contract_id), 0);

    let receipt = h.client.get_receipt(&receipt_id);
    assert_eq!(receipt.rail, PaymentRail::DirectMuxed);
    assert_eq!(receipt.external_tx_hash, Some(tx_hash.clone()));

    let stats = h.client.get_stats();
    assert_eq!(stats.total_direct_settlements, 1);

    // Replay attack with same deposit_tx_hash MUST fail!
    assert_eq!(
        h.client.try_settle_direct_deposit(
            &muxed_id,
            &400i128,
            &Some(external_payer),
            &tx_hash,
            &sig,
        ),
        Err(Ok(OrbitError::TxAlreadySettled))
    );
}

#[test]
#[should_panic]
fn test_rail_b_invalid_signature_rejected() {
    let h = setup();
    let creator = Address::generate(&h.env);
    let external_payer = Address::generate(&h.env);
    let r1 = Address::generate(&h.env);
    h.token_admin.mint(&external_payer, &100i128);

    let splits = make_splits(&h.env, &[(&r1, 10_000, "Merchant")]);
    let muxed_id = h.client.create_link(
        &creator,
        &String::from_str(&h.env, "Forged Sig Test"),
        &h.token_id,
        &100i128,
        &LinkMode::SingleInvoice,
        &splits,
        &0u64,
    );

    let w_address = MuxedAddress::new(h.contract_id.clone(), muxed_id);
    h.token_client
        .transfer(&external_payer, &w_address, &100i128);

    let tx_hash = BytesN::from_array(&h.env, &[0xCCu8; 32]);
    let forged_sig = BytesN::from_array(&h.env, &[0x11u8; 64]);

    h.client
        .settle_direct_deposit(&muxed_id, &100i128, &None, &tx_hash, &forged_sig);
}

#[test]
fn test_rail_b_insufficient_balance_rejected() {
    let h = setup();
    let creator = Address::generate(&h.env);
    let r1 = Address::generate(&h.env);

    let splits = make_splits(&h.env, &[(&r1, 10_000, "Merchant")]);
    let muxed_id = h.client.create_link(
        &creator,
        &String::from_str(&h.env, "Unfunded Direct Deposit"),
        &h.token_id,
        &100i128,
        &LinkMode::SingleInvoice,
        &splits,
        &0u64,
    );

    let tx_hash = BytesN::from_array(&h.env, &[0xDDu8; 32]);
    let sig = sign_direct_deposit(&h, muxed_id, 100i128, &None, &tx_hash);

    assert_eq!(
        h.client
            .try_settle_direct_deposit(&muxed_id, &100i128, &None, &tx_hash, &sig),
        Err(Ok(OrbitError::InsufficientContractBalance))
    );
}

#[test]
fn test_recent_links_and_receipts_ordering() {
    let h = setup();
    let creator = Address::generate(&h.env);
    let payer = Address::generate(&h.env);
    let r1 = Address::generate(&h.env);
    h.token_admin.mint(&payer, &1_000i128);

    let splits = make_splits(&h.env, &[(&r1, 10_000, "Merchant")]);
    let id1 = h.client.create_link(
        &creator,
        &String::from_str(&h.env, "Link One"),
        &h.token_id,
        &100i128,
        &LinkMode::SingleInvoice,
        &splits,
        &0u64,
    );
    let id2 = h.client.create_link(
        &creator,
        &String::from_str(&h.env, "Link Two"),
        &h.token_id,
        &200i128,
        &LinkMode::SingleInvoice,
        &splits,
        &0u64,
    );

    let recent = h.client.get_recent_links(&10);
    assert_eq!(recent.len(), 2);
    assert_eq!(recent.get(0).unwrap().muxed_id, id2);
    assert_eq!(recent.get(1).unwrap().muxed_id, id1);

    h.client
        .pay_muxed(&payer, &MuxedAddress::new(h.contract_id.clone(), id1), &100i128);
    h.client
        .pay_muxed(&payer, &MuxedAddress::new(h.contract_id.clone(), id2), &200i128);

    let receipts = h.client.get_recent_receipts(&10);
    assert_eq!(receipts.len(), 2);
    assert_eq!(receipts.get(0).unwrap().receipt_id, 2);
    assert_eq!(receipts.get(1).unwrap().receipt_id, 1);
}

#[test]
#[should_panic]
fn test_rail_b_payer_spoofing_rejected() {
    let h = setup();
    let creator = Address::generate(&h.env);
    let real_payer = Address::generate(&h.env);
    let spoofed_payer = Address::generate(&h.env);
    let r1 = Address::generate(&h.env);
    h.token_admin.mint(&real_payer, &200i128);

    let splits = make_splits(&h.env, &[(&r1, 10_000, "Merchant")]);
    let muxed_id = h.client.create_link(
        &creator,
        &String::from_str(&h.env, "Payer Binding Test"),
        &h.token_id,
        &200i128,
        &LinkMode::SingleInvoice,
        &splits,
        &0u64,
    );

    let w_address = MuxedAddress::new(h.contract_id.clone(), muxed_id);
    h.token_client.transfer(&real_payer, &w_address, &200i128);

    let tx_hash = BytesN::from_array(&h.env, &[0xEEu8; 32]);
    let sig = sign_direct_deposit(&h, muxed_id, 200i128, &Some(real_payer), &tx_hash);

    // Caller tries to substitute a different payer address -> must fail ed25519_verify!
    h.client.settle_direct_deposit(
        &muxed_id,
        &200i128,
        &Some(spoofed_payer),
        &tx_hash,
        &sig,
    );
}

#[test]
fn test_rail_b_refund_rescues_stuck_deposit_and_blocks_replay() {
    let h = setup();
    let creator = Address::generate(&h.env);
    let sender = Address::generate(&h.env);
    let r1 = Address::generate(&h.env);
    h.token_admin.mint(&sender, &500i128);

    let splits = make_splits(&h.env, &[(&r1, 10_000, "Merchant")]);
    let muxed_id = h.client.create_link(
        &creator,
        &String::from_str(&h.env, "Soon Cancelled Link"),
        &h.token_id,
        &300i128,
        &LinkMode::SingleInvoice,
        &splits,
        &0u64,
    );

    // Creator cancels the link, then an external wallet still sends 300 directly to W...
    h.client.cancel_link(&creator, &muxed_id);
    let w_address = MuxedAddress::new(h.contract_id.clone(), muxed_id);
    h.token_client.transfer(&sender, &w_address, &300i128);
    assert_eq!(h.token_client.balance(&h.contract_id), 300i128);
    assert_eq!(h.token_client.balance(&sender), 200i128);

    let tx_hash = BytesN::from_array(&h.env, &[0x77u8; 32]);
    let refund_sig = sign_refund(&h, muxed_id, 300i128, &sender, &tx_hash);

    h.client.refund_direct_deposit(
        &muxed_id,
        &h.token_id,
        &300i128,
        &sender,
        &tx_hash,
        &refund_sig,
    );

    assert_eq!(h.token_client.balance(&sender), 500i128);
    assert_eq!(h.token_client.balance(&h.contract_id), 0i128);
    assert!(h.client.is_tx_settled(&tx_hash));

    // Double refund replay must fail
    assert_eq!(
        h.client.try_refund_direct_deposit(
            &muxed_id,
            &h.token_id,
            &300i128,
            &sender,
            &tx_hash,
            &refund_sig,
        ),
        Err(Ok(OrbitError::TxAlreadySettled))
    );
}

#[test]
fn test_rail_b_refund_rejected_on_active_link() {
    let h = setup();
    let creator = Address::generate(&h.env);
    let sender = Address::generate(&h.env);
    let r1 = Address::generate(&h.env);
    h.token_admin.mint(&sender, &200i128);

    let splits = make_splits(&h.env, &[(&r1, 10_000, "Merchant")]);
    let muxed_id = h.client.create_link(
        &creator,
        &String::from_str(&h.env, "Active Link"),
        &h.token_id,
        &200i128,
        &LinkMode::SingleInvoice,
        &splits,
        &0u64,
    );

    let w_address = MuxedAddress::new(h.contract_id.clone(), muxed_id);
    h.token_client.transfer(&sender, &w_address, &200i128);

    let tx_hash = BytesN::from_array(&h.env, &[0x88u8; 32]);
    let refund_sig = sign_refund(&h, muxed_id, 200i128, &sender, &tx_hash);

    assert_eq!(
        h.client.try_refund_direct_deposit(
            &muxed_id,
            &h.token_id,
            &200i128,
            &sender,
            &tx_hash,
            &refund_sig,
        ),
        Err(Ok(OrbitError::LinkStillActive))
    );
}

#[test]
fn test_set_attestor_rotation() {
    let h = setup();
    let creator = Address::generate(&h.env);
    let payer = Address::generate(&h.env);
    let r1 = Address::generate(&h.env);
    h.token_admin.mint(&payer, &100i128);

    let new_key = SigningKey::from_bytes(&[99u8; 32]);
    let new_pub = BytesN::from_array(&h.env, &new_key.verifying_key().to_bytes());
    h.client.set_attestor(&new_pub);

    let splits = make_splits(&h.env, &[(&r1, 10_000, "Merchant")]);
    let muxed_id = h.client.create_link(
        &creator,
        &String::from_str(&h.env, "Rotated Attestor"),
        &h.token_id,
        &100i128,
        &LinkMode::SingleInvoice,
        &splits,
        &0u64,
    );

    let w_address = MuxedAddress::new(h.contract_id.clone(), muxed_id);
    h.token_client.transfer(&payer, &w_address, &100i128);

    let tx_hash = BytesN::from_array(&h.env, &[0x55u8; 32]);
    let payer_opt = Some(payer.clone());
    let msg = OrbitPayContract::build_attestation_message(
        &h.env,
        &h.contract_id,
        muxed_id,
        &h.token_id,
        100i128,
        &payer_opt,
        &tx_hash,
    );
    let mut raw = alloc_vec_bytes(msg.len() as usize);
    msg.copy_into_slice(&mut raw);
    let new_sig = BytesN::from_array(&h.env, &new_key.sign(&raw).to_bytes());

    let receipt_id = h.client.settle_direct_deposit(
        &muxed_id,
        &100i128,
        &payer_opt,
        &tx_hash,
        &new_sig,
    );
    assert_eq!(receipt_id, 1);
    assert_eq!(h.token_client.balance(&r1), 100i128);
}

#[test]
#[should_panic]
fn test_real_auth_blocks_unauthenticated_create_link() {
    let env = Env::default();
    let contract_id = env.register(OrbitPayContract, ());
    let client = OrbitPayContractClient::new(&env, &contract_id);
    let admin = Address::generate(&env);
    let creator = Address::generate(&env);
    let token = Address::generate(&env);
    let r1 = Address::generate(&env);
    let attestor = BytesN::from_array(&env, &[1u8; 32]);

    client.init(&admin, &attestor);
    let splits = make_splits(&env, &[(&r1, 10_000, "Merchant")]);
    // No mock_all_auths -> creator.require_auth() must panic!
    client.create_link(
        &creator,
        &String::from_str(&env, "Unauthorized"),
        &token,
        &100i128,
        &LinkMode::SingleInvoice,
        &splits,
        &0u64,
    );
}

#[test]
#[should_panic]
fn test_real_auth_blocks_non_admin_set_attestor() {
    let env = Env::default();
    let contract_id = env.register(OrbitPayContract, ());
    let client = OrbitPayContractClient::new(&env, &contract_id);
    let admin = Address::generate(&env);
    let attestor = BytesN::from_array(&env, &[1u8; 32]);
    let new_attestor = BytesN::from_array(&env, &[2u8; 32]);

    client.init(&admin, &attestor);
    // No mock_all_auths -> admin.require_auth() must panic!
    client.set_attestor(&new_attestor);
}

#[test]
fn test_zero_loss_invariant_property_across_varied_splits() {
    let h = setup();
    let creator = Address::generate(&h.env);
    let payer = Address::generate(&h.env);

    let amounts = [
        1i128,
        7,
        99,
        101,
        9_999,
        123_456_789,
        500_000_001,
        99_999_999_999,
    ];
    let split_configs: &[&[u32]] = &[
        &[10_000],
        &[5_001, 4_999],
        &[3_334, 3_333, 3_333],
        &[4_111, 2_222, 1_999, 1_668],
        &[1_250, 1_250, 1_250, 1_250, 1_250, 1_250, 1_250, 1_250],
    ];

    for (cfg_idx, cfg) in split_configs.iter().enumerate() {
        let mut addrs = alloc::vec::Vec::new();
        let mut splits = Vec::new(&h.env);
        for (_i, bps) in cfg.iter().enumerate() {
            let addr = Address::generate(&h.env);
            splits.push_back(SplitRule {
                recipient: addr.clone(),
                bps: *bps,
                label: String::from_str(&h.env, "R"),
            });
            addrs.push(addr);
        }

        let muxed_id = h.client.create_link(
            &creator,
            &String::from_str(&h.env, "Invariant"),
            &h.token_id,
            &0i128,
            &LinkMode::ReusableLink,
            &splits,
            &0u64,
        );
        let w_address = MuxedAddress::new(h.contract_id.clone(), muxed_id);

        for (amt_idx, amt) in amounts.iter().enumerate() {
            h.token_admin.mint(&payer, amt);
            let before_sum: i128 = addrs.iter().map(|a| h.token_client.balance(a)).sum();
            h.client.pay_muxed(&payer, &w_address, amt);
            let after_sum: i128 = addrs.iter().map(|a| h.token_client.balance(a)).sum();

            assert_eq!(
                after_sum - before_sum,
                *amt,
                "Invariant violated at cfg={} amt_idx={}",
                cfg_idx,
                amt_idx
            );
            assert_eq!(h.token_client.balance(&h.contract_id), 0);
        }
    }
}
