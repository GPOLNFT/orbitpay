use soroban_sdk::{Env, Vec};

use crate::errors::OrbitError;
use crate::types::{PayoutEntry, SplitRule, BPS_DENOMINATOR, MAX_LABEL_LEN, MAX_SPLITS};

/// Validates split rules:
/// - 1 to 8 recipients
/// - every rule has `bps > 0` and non-empty label <= 32 bytes
/// - exact sum of `bps` equals `10_000` (100.00%)
pub fn validate_splits(splits: &Vec<SplitRule>) -> Result<(), OrbitError> {
    let len = splits.len();
    if len == 0 || len > MAX_SPLITS {
        return Err(OrbitError::InvalidSplitsCount);
    }

    let mut sum: u32 = 0;
    for rule in splits.iter() {
        if rule.bps == 0 || rule.bps > BPS_DENOMINATOR {
            return Err(OrbitError::InvalidSplitBps);
        }
        let label_len = rule.label.len();
        if label_len == 0 || label_len > MAX_LABEL_LEN {
            return Err(OrbitError::InvalidSplitLabel);
        }
        sum = sum.checked_add(rule.bps).ok_or(OrbitError::MathOverflow)?;
    }

    if sum != BPS_DENOMINATOR {
        return Err(OrbitError::SplitSumMismatch);
    }

    Ok(())
}

/// Zero-loss stroop distribution:
/// Computes floor shares for every recipient and assigns any indivisible stroop
/// remainder deterministically to the primary recipient (`splits[0]`) so that
/// `sum(payouts) == total_amount` always holds with zero dust trapped in contract.
pub fn compute_zero_loss_payouts(
    env: &Env,
    total_amount: i128,
    splits: &Vec<SplitRule>,
) -> Result<Vec<PayoutEntry>, OrbitError> {
    if total_amount <= 0 {
        return Err(OrbitError::InvalidAmount);
    }

    let denom = BPS_DENOMINATOR as i128;
    let mut shares = Vec::<i128>::new(env);
    let mut allocated: i128 = 0;

    for rule in splits.iter() {
        let share = total_amount
            .checked_mul(rule.bps as i128)
            .ok_or(OrbitError::MathOverflow)?
            .checked_div(denom)
            .ok_or(OrbitError::MathOverflow)?;
        shares.push_back(share);
        allocated = allocated
            .checked_add(share)
            .ok_or(OrbitError::MathOverflow)?;
    }

    let remainder = total_amount
        .checked_sub(allocated)
        .ok_or(OrbitError::MathOverflow)?;

    let mut payouts = Vec::<PayoutEntry>::new(env);
    for (idx, rule) in splits.iter().enumerate() {
        let base_share = shares.get(idx as u32).ok_or(OrbitError::MathOverflow)?;
        let final_share = if idx == 0 {
            base_share
                .checked_add(remainder)
                .ok_or(OrbitError::MathOverflow)?
        } else {
            base_share
        };

        payouts.push_back(PayoutEntry {
            recipient: rule.recipient,
            amount: final_share,
        });
    }

    Ok(payouts)
}
