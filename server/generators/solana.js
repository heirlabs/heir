import { calculateIslamicShares } from '../templates/islamicLaw.js';
import { calculateJewishShares } from '../templates/jewishLaw.js';
import { calculateChristianShares } from '../templates/christianLaw.js';
import { calculateHinduShares } from '../templates/hinduLaw.js';
import { calculateChineseShares } from '../templates/chineseLaw.js';
import { calculateJapaneseShares } from '../templates/japaneseLaw.js';
import { calculateAfricanShares } from '../templates/africanLaw.js';
import { calculateIndigenousShares } from '../templates/indigenousLaw.js';
import { calculateCommonLawDistribution } from '../templates/commonLaw.js';
import { calculateCivilLawDistribution } from '../templates/civilLaw.js';
import { loadJurisdictionRules, extractForcedHeirship } from '../services/jurisdictionLoader.js';
import { calculateMultiReligionDistribution, validateMultiReligionTemplate } from '../services/multiReligionDistributor.js';
import { generateMultiChainSecurityReport } from '../services/multiChainSecurityValidator.js';
import { validateInputSecurity } from '../services/contractSecurityValidator.js';

export function generateSolanaContract(input) {
  const { blockchain, ownerAddress, beneficiaries, assets, inheritanceTemplate, deadMansSwitch, jurisdiction, ownership } = input;
  
  // Validate input security before generation
  const securityIssues = validateInputSecurity(input);
  if (securityIssues.length > 0) {
    console.warn('[Solana Security] Input validation issues:', securityIssues);
  }

  // Check if multi-religion / combined mode
  const isCombinedMode = inheritanceTemplate?.combinedMode === true;
  let distribution;
  let distributionPools = [];
  
  if (isCombinedMode) {
    // Validate multi-religion template
    const validation = validateMultiReligionTemplate(inheritanceTemplate);
    if (!validation.isValid) {
      console.warn('[Solana] Multi-religion template validation errors:', validation.errors);
    }
    
    // Calculate combined distribution using multi-religion service
    const multiResult = calculateMultiReligionDistribution(beneficiaries, inheritanceTemplate, jurisdiction);
    distribution = multiResult.combined;
    distributionPools = multiResult.pools || [];
    
    console.log('[Solana] Multi-religion distribution:', JSON.stringify({
      combinedMode: true,
      poolCount: distributionPools.length,
      pools: distributionPools.map(p => ({ type: p.ruleType, allocation: p.allocationBps }))
    }));
  } else {
    // Single template mode - use existing calculation
    distribution = calculateDistribution(beneficiaries, inheritanceTemplate, jurisdiction);
  }

  // Extract dead man's switch parameters
  const inactivityPeriod = deadMansSwitch?.lockupPeriod || 31536000; // Default 1 year
  const gracePeriod = deadMansSwitch?.gracePeriod || 2592000; // Default 30 days
  
  // Determine ownership mode (default to single if not specified)
  const isMultisig = ownership?.mode === 'multisig' && ownership?.signers?.length > 0;
  const signers = isMultisig ? ownership.signers : [ownerAddress];
  const threshold = isMultisig ? (ownership.threshold || 1) : 1;

  // Generate Anchor program code following heirlabs/estate patterns
  const contractCode = `// ============================================================
// HEIR.ES Inheritance Contract for Solana (Anchor Framework)
// ============================================================
// 
// DEPLOYMENT INSTRUCTIONS:
// 1. Install Solana CLI and Anchor: https://www.anchor-lang.com/docs/installation
// 2. Create a new Anchor project: anchor init inheritance_contract
// 3. Replace lib.rs with this code
// 4. Generate your program keypair:
//    solana-keygen new -o target/deploy/inheritance_contract-keypair.json
// 5. Get your Program ID:
//    solana address -k target/deploy/inheritance_contract-keypair.json
// 6. Replace "YourProgramIdHere" below with your Program ID
// 7. Build: anchor build
// 8. Deploy: anchor deploy --provider.cluster devnet
//
// Owner Address: ${ownerAddress}${isMultisig ? `
// MULTISIG ENABLED: ${threshold}-of-${signers.length} approvals required
// Signers: ${signers.map(s => s.slice(0, 10) + '...').join(', ')}` : ''}
// Inactivity Period: ${inactivityPeriod} seconds (${Math.round(inactivityPeriod / 86400)} days)
// Grace Period: ${gracePeriod} seconds (${Math.round(gracePeriod / 86400)} days)
// ============================================================

use anchor_lang::prelude::*;
use anchor_spl::token::{self, Token, TokenAccount, Transfer};
use anchor_spl::associated_token::AssociatedToken;

// Use environment variable for Program ID, or default to a placeholder that must be updated before deployment
const PROGRAM_ID = process.env.SOLANA_PROGRAM_ID || "11111111111111111111111111111111"; 
declare_id!(PROGRAM_ID);

// Constants following heirlabs/estate patterns
pub const MIN_INACTIVITY_PERIOD: i64 = 24 * 60 * 60;              // 24 hours
pub const MAX_INACTIVITY_PERIOD: i64 = 300 * 365 * 24 * 60 * 60; // 300 years
pub const MIN_GRACE_PERIOD: i64 = 24 * 60 * 60;                  // 24 hours
pub const MAX_GRACE_PERIOD: i64 = 90 * 24 * 60 * 60;            // 90 days
pub const MAX_BENEFICIARIES: u8 = 10;
pub const MAX_OWNERS: u8 = 10;                                   // Max multisig owners
pub const ESTATE_FEE: u64 = 100_000_000; // 0.1 SOL

#[program]
pub mod inheritance_contract {
    use super::*;

    /// Initialize the estate account
    /// Following heirlabs/estate pattern with inactivity period and grace period${isMultisig ? `
    /// MULTISIG: Requires ${threshold} of ${signers.length} owner signatures for admin actions` : ''}
    pub fn create_estate(
        ctx: Context<CreateEstate>,
        inactivity_period: i64,
        grace_period: i64,${isMultisig ? `
        owners: Vec<Pubkey>,
        threshold: u8,` : ''}
    ) -> Result<()> {
        // Validate periods
        require!(
            inactivity_period >= MIN_INACTIVITY_PERIOD && inactivity_period <= MAX_INACTIVITY_PERIOD,
            InheritanceError::InvalidInactivityPeriod
        );
        require!(
            grace_period >= MIN_GRACE_PERIOD && grace_period <= MAX_GRACE_PERIOD,
            InheritanceError::InvalidGracePeriod
        );
${isMultisig ? `
        // Validate multisig configuration
        require!(
            !owners.is_empty() && owners.len() <= MAX_OWNERS as usize,
            InheritanceError::InvalidOwnersCount
        );
        require!(
            threshold > 0 && threshold as usize <= owners.len(),
            InheritanceError::InvalidThreshold
        );
` : ''}
        let estate = &mut ctx.accounts.estate;
        estate.authority = ctx.accounts.authority.key();
        estate.inactivity_period = inactivity_period;
        estate.grace_period = grace_period;
        estate.last_check_in = Clock::get()?.unix_timestamp;
        estate.is_active = true;
        estate.is_locked = false;
        estate.is_terminated = false;
        estate.bump = ctx.bumps.estate;
        estate.beneficiaries = Vec::new();
        estate.shares = Vec::new();
        estate.claimed = Vec::new();${isMultisig ? `
        estate.owners = owners;
        estate.threshold = threshold;
        estate.is_multisig = true;` : `
        estate.owners = vec![ctx.accounts.authority.key()];
        estate.threshold = 1;
        estate.is_multisig = false;`}
        
        emit!(EstateCreated {
            estate: ctx.accounts.estate.key(),
            authority: ctx.accounts.authority.key(),
            inactivity_period,
            grace_period,${isMultisig ? `
            is_multisig: true,
            threshold,` : ''}
        });
        
        Ok(())
    }

${isMultisig ? `    /// Helper function to validate multisig threshold from remaining accounts
    fn validate_multisig_threshold(estate: &Estate, remaining_accounts: &[AccountInfo]) -> Result<()> {
        if !estate.is_multisig {
            return Ok(());
        }
        
        let mut valid_signer_count: u8 = 0;
        let mut seen_signers: Vec<Pubkey> = Vec::new();
        
        for account in remaining_accounts.iter() {
            if account.is_signer {
                let signer_key = account.key();
                // Check if signer is an owner and not already counted
                if estate.owners.contains(&signer_key) && !seen_signers.contains(&signer_key) {
                    valid_signer_count += 1;
                    seen_signers.push(signer_key);
                }
            }
        }
        
        require!(
            valid_signer_count >= estate.threshold,
            InheritanceError::InsufficientSigners
        );
        
        Ok(())
    }

` : ''}    /// Check-in to reset the dead man's switch timer
    /// Following heirlabs/estate check-in pattern${isMultisig ? `
    /// MULTISIG: Requires ${threshold} owner signatures via remaining_accounts` : ''}
    pub fn check_in(ctx: Context<CheckIn>) -> Result<()> {
        let estate = &mut ctx.accounts.estate;
        require!(estate.is_active && !estate.is_terminated, InheritanceError::EstateInactive);
        require!(!estate.is_locked, InheritanceError::EstateLocked);
        ${isMultisig ? `
        // Validate multisig threshold
        Self::validate_multisig_threshold(&estate, ctx.remaining_accounts)?;
        ` : ''}
        estate.last_check_in = Clock::get()?.unix_timestamp;
        
        emit!(EstateCheckedIn {
            estate: ctx.accounts.estate.key(),
            timestamp: estate.last_check_in,
        });
        
        Ok(())
    }

    /// Update estate beneficiaries and allocations
    /// Beneficiaries must sum to 100% (10000 basis points)${isMultisig ? `
    /// MULTISIG: Requires ${threshold} owner signatures via remaining_accounts` : ''}
    pub fn update_beneficiaries(
        ctx: Context<UpdateBeneficiaries>,
        beneficiaries: Vec<Pubkey>,
        shares: Vec<u16>, // Basis points (0-10000), must sum to 10000
    ) -> Result<()> {
        require!(
            beneficiaries.len() == shares.len(),
            InheritanceError::InvalidInput
        );
        require!(
            beneficiaries.len() <= MAX_BENEFICIARIES as usize,
            InheritanceError::TooManyBeneficiaries
        );
        
        // Validate shares sum to 100%
        let total_shares: u32 = shares.iter().map(|&s| s as u32).sum();
        require!(total_shares == 10000, InheritanceError::InvalidBeneficiaryShares);
        
        let estate = &mut ctx.accounts.estate;
        require!(estate.is_active && !estate.is_terminated, InheritanceError::EstateInactive);
        require!(!estate.is_locked, InheritanceError::EstateLocked);
        ${isMultisig ? `
        // Validate multisig threshold
        Self::validate_multisig_threshold(&estate, ctx.remaining_accounts)?;
        ` : ''}
        // Reset check-in when updating beneficiaries
        estate.last_check_in = Clock::get()?.unix_timestamp;
        estate.beneficiaries = beneficiaries;
        estate.shares = shares;
        estate.claimed = vec![false; estate.beneficiaries.len()];
        
        emit!(BeneficiaryUpdated {
            estate: ctx.accounts.estate.key(),
            beneficiary_count: estate.beneficiaries.len() as u8,
        });
        
        Ok(())
    }

    /// Trigger inheritance - marks estate as claimable
    /// Can be called after inactivity period + grace period has elapsed
    pub fn trigger_inheritance(ctx: Context<TriggerInheritance>) -> Result<()> {
        let estate = &ctx.accounts.estate;
        require!(estate.is_active && !estate.is_terminated, InheritanceError::EstateInactive);
        require!(!estate.is_locked, InheritanceError::EstateLocked);
        
        let current_time = Clock::get()?.unix_timestamp;
        let time_since_check_in = current_time - estate.last_check_in;
        let total_wait_time = estate.inactivity_period + estate.grace_period;
        
        require!(
            time_since_check_in >= total_wait_time,
            InheritanceError::NotYetClaimable
        );
        
        // Estate becomes claimable (this is implicit - beneficiaries can now claim)
        // In heirlabs/estate, there's an is_claimable flag, but we'll use the time check
        
        emit!(InheritanceTriggered {
            estate: ctx.accounts.estate.key(),
            timestamp: current_time,
        });
        
        Ok(())
    }

    /// Claim native SOL allocation
    /// Following heirlabs/estate claim pattern
    pub fn claim_inheritance(
        ctx: Context<ClaimInheritance>,
        beneficiary_index: u8,
    ) -> Result<()> {
        let estate = &mut ctx.accounts.estate;
        require!(estate.is_active && !estate.is_terminated, InheritanceError::EstateInactive);
        require!(!estate.is_locked, InheritanceError::EstateLocked);
        
        // Check if claimable (inactivity + grace period elapsed)
        let current_time = Clock::get()?.unix_timestamp;
        let time_since_check_in = current_time - estate.last_check_in;
        let total_wait_time = estate.inactivity_period + estate.grace_period;
        
        require!(
            time_since_check_in >= total_wait_time,
            InheritanceError::NotYetClaimable
        );
        
        require!(
            beneficiary_index < estate.beneficiaries.len() as u8,
            InheritanceError::InvalidBeneficiaryIndex
        );
        
        let idx = beneficiary_index as usize;
        require!(
            estate.beneficiaries[idx] == ctx.accounts.beneficiary.key(),
            InheritanceError::NotABeneficiary
        );
        
        require!(!estate.claimed[idx], InheritanceError::AlreadyClaimed);
        
        let share = estate.shares[idx];
        let balance = ctx.accounts.estate_account.lamports();
        let amount = ((balance as u128 * share as u128) / 10000) as u64;
        
        require!(amount > 0, InheritanceError::NoAssetsToClaim);
        
        // Transfer SOL
        **ctx.accounts.estate_account.to_account_info().try_borrow_mut_lamports()? -= amount;
        **ctx.accounts.beneficiary.to_account_info().try_borrow_mut_lamports()? += amount;
        
        // Mark as claimed
        estate.claimed[idx] = true;
        
        emit!(ClaimExecuted {
            estate: ctx.accounts.estate.key(),
            beneficiary: ctx.accounts.beneficiary.key(),
            amount,
            beneficiary_index,
        });
        
        Ok(())
    }

    /// Claim SPL tokens
    pub fn claim_tokens(
        ctx: Context<ClaimTokens>,
        beneficiary_index: u8,
    ) -> Result<()> {
        let estate = &mut ctx.accounts.estate;
        require!(estate.is_active && !estate.is_terminated, InheritanceError::EstateInactive);
        require!(!estate.is_locked, InheritanceError::EstateLocked);
        
        // Check if claimable
        let current_time = Clock::get()?.unix_timestamp;
        let time_since_check_in = current_time - estate.last_check_in;
        let total_wait_time = estate.inactivity_period + estate.grace_period;
        
        require!(
            time_since_check_in >= total_wait_time,
            InheritanceError::NotYetClaimable
        );
        
        require!(
            beneficiary_index < estate.beneficiaries.len() as u8,
            InheritanceError::InvalidBeneficiaryIndex
        );
        
        let idx = beneficiary_index as usize;
        require!(
            estate.beneficiaries[idx] == ctx.accounts.beneficiary.key(),
            InheritanceError::NotABeneficiary
        );
        
        require!(!estate.claimed[idx], InheritanceError::AlreadyClaimed);
        
        let share = estate.shares[idx];
        let token_amount = ctx.accounts.estate_token_account.amount;
        let transfer_amount = (token_amount * share as u64) / 10000;
        
        require!(transfer_amount > 0, InheritanceError::NoAssetsToClaim);
        
        // Transfer tokens
        let cpi_accounts = Transfer {
            from: ctx.accounts.estate_token_account.to_account_info(),
            to: ctx.accounts.beneficiary_token_account.to_account_info(),
            authority: ctx.accounts.estate.to_account_info(),
        };
        
        let cpi_program = ctx.accounts.token_program.to_account_info();
        let cpi_ctx = CpiContext::new_with_signer(
            cpi_program,
            cpi_accounts,
            &[&[b"estate", estate.authority.as_ref(), &[estate.bump]]],
        );
        
        token::transfer(cpi_ctx, transfer_amount)?;
        
        emit!(ClaimExecuted {
            estate: ctx.accounts.estate.key(),
            beneficiary: ctx.accounts.beneficiary.key(),
            amount: transfer_amount,
            beneficiary_index,
        });
        
        Ok(())
    }

    /// Emergency lock - locks the estate preventing all claims
    /// Following heirlabs/estate emergency lock pattern${isMultisig ? `
    /// MULTISIG: Requires ${threshold} owner signatures via remaining_accounts` : ''}
    pub fn emergency_lock(ctx: Context<EmergencyLock>) -> Result<()> {
        let estate = &mut ctx.accounts.estate;
        require!(estate.is_active && !estate.is_terminated, InheritanceError::EstateInactive);
        require!(!estate.is_locked, InheritanceError::EstateAlreadyLocked);
        ${isMultisig ? `
        // Validate multisig threshold
        Self::validate_multisig_threshold(&estate, ctx.remaining_accounts)?;
        ` : ''}
        estate.is_locked = true;
        
        emit!(EstateLocked {
            estate: ctx.accounts.estate.key(),
            timestamp: Clock::get()?.unix_timestamp,
        });
        
        Ok(())
    }

    /// Emergency unlock - unlocks the estate
    /// Following heirlabs/estate emergency unlock pattern${isMultisig ? `
    /// MULTISIG: Requires ${threshold} owner signatures via remaining_accounts` : ''}
    pub fn emergency_unlock(
        ctx: Context<EmergencyUnlock>,
        verification_code: String,
    ) -> Result<()> {
        let estate = &mut ctx.accounts.estate;
        require!(estate.is_active && !estate.is_terminated, InheritanceError::EstateInactive);
        require!(estate.is_locked, InheritanceError::EstateNotLocked);
        ${isMultisig ? `
        // Validate multisig threshold
        Self::validate_multisig_threshold(&estate, ctx.remaining_accounts)?;
        ` : ''}
        // In production, verify the verification code
        // For now, we'll just require authority signature
        estate.is_locked = false;
        
        emit!(EstateUnlocked {
            estate: ctx.accounts.estate.key(),
            timestamp: Clock::get()?.unix_timestamp,
        });
        
        Ok(())
    }

    /// Close estate and reclaim assets (kill switch)${isMultisig ? `
    /// MULTISIG: Requires ${threshold} owner signatures via remaining_accounts` : ''}
    pub fn close_estate(ctx: Context<CloseEstate>) -> Result<()> {
        let estate = &mut ctx.accounts.estate;
        require!(estate.is_active, InheritanceError::EstateInactive);
        ${isMultisig ? `
        // Validate multisig threshold
        Self::validate_multisig_threshold(&estate, ctx.remaining_accounts)?;
        ` : ''}
        estate.is_terminated = true;
        estate.is_active = false;
        
        // Transfer remaining SOL to authority
        let balance = ctx.accounts.estate_account.lamports();
        **ctx.accounts.estate_account.to_account_info().try_borrow_mut_lamports()? -= balance;
        **ctx.accounts.authority.to_account_info().try_borrow_mut_lamports()? += balance;
        
        emit!(EstateClosed {
            estate: ctx.accounts.estate.key(),
            authority: ctx.accounts.authority.key(),
        });
        
        Ok(())
    }
}

#[derive(Accounts)]
pub struct CreateEstate<'info> {
    #[account(
        init,
        payer = authority,
        space = 8 + Estate::LEN,
        seeds = [b"estate", authority.key().as_ref()],
        bump
    )]
    pub estate: Account<'info, Estate>,
    
    #[account(mut)]
    pub authority: Signer<'info>,
    
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct CheckIn<'info> {
    #[account(
        mut,
        seeds = [b"estate", estate.authority.as_ref()],
        bump = estate.bump,
        has_one = authority @ InheritanceError::Unauthorized
    )]
    pub estate: Account<'info, Estate>,
    
    pub authority: Signer<'info>,
}

#[derive(Accounts)]
pub struct UpdateBeneficiaries<'info> {
    #[account(
        mut,
        seeds = [b"estate", estate.authority.as_ref()],
        bump = estate.bump,
        has_one = authority @ InheritanceError::Unauthorized
    )]
    pub estate: Account<'info, Estate>,
    
    pub authority: Signer<'info>,
}

#[derive(Accounts)]
pub struct TriggerInheritance<'info> {
    #[account(
        seeds = [b"estate", estate.authority.as_ref()],
        bump = estate.bump
    )]
    pub estate: Account<'info, Estate>,
}

#[derive(Accounts)]
pub struct ClaimInheritance<'info> {
    #[account(
        mut,
        seeds = [b"estate", estate.authority.as_ref()],
        bump = estate.bump
    )]
    pub estate: Account<'info, Estate>,
    
    #[account(mut)]
    /// CHECK: Estate PDA account
    pub estate_account: AccountInfo<'info>,
    
    #[account(mut)]
    pub beneficiary: Signer<'info>,
}

#[derive(Accounts)]
pub struct ClaimTokens<'info> {
    #[account(
        mut,
        seeds = [b"estate", estate.authority.as_ref()],
        bump = estate.bump
    )]
    pub estate: Account<'info, Estate>,
    
    #[account(mut)]
    pub estate_token_account: Account<'info, TokenAccount>,
    
    #[account(mut)]
    pub beneficiary_token_account: Account<'info, TokenAccount>,
    
    pub beneficiary: Signer<'info>,
    
    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct EmergencyLock<'info> {
    #[account(
        mut,
        seeds = [b"estate", estate.authority.as_ref()],
        bump = estate.bump,
        has_one = authority @ InheritanceError::Unauthorized
    )]
    pub estate: Account<'info, Estate>,
    
    pub authority: Signer<'info>,
}

#[derive(Accounts)]
pub struct EmergencyUnlock<'info> {
    #[account(
        mut,
        seeds = [b"estate", estate.authority.as_ref()],
        bump = estate.bump,
        has_one = authority @ InheritanceError::Unauthorized
    )]
    pub estate: Account<'info, Estate>,
    
    pub authority: Signer<'info>,
}

#[derive(Accounts)]
pub struct CloseEstate<'info> {
    #[account(
        mut,
        seeds = [b"estate", estate.authority.as_ref()],
        bump = estate.bump,
        has_one = authority @ InheritanceError::Unauthorized
    )]
    pub estate: Account<'info, Estate>,
    
    #[account(mut)]
    /// CHECK: Estate PDA account
    pub estate_account: AccountInfo<'info>,
    
    pub authority: Signer<'info>,
}

#[account]
pub struct Estate {
    pub authority: Pubkey,
    pub inactivity_period: i64,
    pub grace_period: i64,
    pub last_check_in: i64,
    pub is_active: bool,
    pub is_locked: bool,
    pub is_terminated: bool,
    pub beneficiaries: Vec<Pubkey>,
    pub shares: Vec<u16>, // Basis points (0-10000)
    pub claimed: Vec<bool>,
    pub bump: u8,
    // Multisig fields
    pub owners: Vec<Pubkey>,
    pub threshold: u8,
    pub is_multisig: bool,
}

impl Estate {
    pub const LEN: usize = 32 + // authority
        8 + // inactivity_period
        8 + // grace_period
        8 + // last_check_in
        1 + // is_active
        1 + // is_locked
        1 + // is_terminated
        4 + (32 * MAX_BENEFICIARIES as usize) + // beneficiaries (max 10)
        4 + (2 * MAX_BENEFICIARIES as usize) + // shares (max 10)
        4 + (1 * MAX_BENEFICIARIES as usize) + // claimed (max 10)
        1 + // bump
        4 + (32 * MAX_OWNERS as usize) + // owners (max 10)
        1 + // threshold
        1; // is_multisig
}

// Events following heirlabs/estate pattern
#[event]
pub struct EstateCreated {
    pub estate: Pubkey,
    pub authority: Pubkey,
    pub inactivity_period: i64,
    pub grace_period: i64,${isMultisig ? `
    pub is_multisig: bool,
    pub threshold: u8,` : ''}
}

#[event]
pub struct EstateCheckedIn {
    pub estate: Pubkey,
    pub timestamp: i64,
}

#[event]
pub struct BeneficiaryUpdated {
    pub estate: Pubkey,
    pub beneficiary_count: u8,
}

#[event]
pub struct InheritanceTriggered {
    pub estate: Pubkey,
    pub timestamp: i64,
}

#[event]
pub struct ClaimExecuted {
    pub estate: Pubkey,
    pub beneficiary: Pubkey,
    pub amount: u64,
    pub beneficiary_index: u8,
}

#[event]
pub struct EstateLocked {
    pub estate: Pubkey,
    pub timestamp: i64,
}

#[event]
pub struct EstateUnlocked {
    pub estate: Pubkey,
    pub timestamp: i64,
}

#[event]
pub struct EstateClosed {
    pub estate: Pubkey,
    pub authority: Pubkey,
}

#[error_code]
pub enum InheritanceError {
    #[msg("Invalid inactivity period")]
    InvalidInactivityPeriod,
    #[msg("Invalid grace period")]
    InvalidGracePeriod,
    #[msg("Estate is not active")]
    EstateInactive,
    #[msg("Estate is locked")]
    EstateLocked,
    #[msg("Estate is already locked")]
    EstateAlreadyLocked,
    #[msg("Estate is not locked")]
    EstateNotLocked,
    #[msg("Not yet claimable - waiting periods not elapsed")]
    NotYetClaimable,
    #[msg("Not a beneficiary")]
    NotABeneficiary,
    #[msg("Invalid beneficiary index")]
    InvalidBeneficiaryIndex,
    #[msg("Already claimed")]
    AlreadyClaimed,
    #[msg("No assets to claim")]
    NoAssetsToClaim,
    #[msg("Unauthorized")]
    Unauthorized,
    #[msg("Invalid input")]
    InvalidInput,
    #[msg("Too many beneficiaries (max 10)")]
    TooManyBeneficiaries,
    #[msg("Invalid beneficiary shares - must sum to 100%")]
    InvalidBeneficiaryShares,${isMultisig ? `
    #[msg("Invalid number of owners (1-10 required)")]
    InvalidOwnersCount,
    #[msg("Invalid threshold (must be 1 to number of owners)")]
    InvalidThreshold,
    #[msg("Insufficient signers for multisig operation")]
    InsufficientSigners,` : ''}
}`;

  // Generate template description for contract info
  const templateDescription = isCombinedMode
    ? `${inheritanceTemplate.primary?.type} (${inheritanceTemplate.primary?.allocation}%) + ${inheritanceTemplate.secondary?.type} (${inheritanceTemplate.secondary?.allocation}%)`
    : inheritanceTemplate?.type || 'common-law';

  const contractInfo = {
    blockchain: 'Solana',
    language: 'Rust/Anchor',
    version: '0.29.0',
    features: [
      'Dead man\'s switch (inactivity period + grace period)',
      'Check-in system to reset timer',
      'Beneficiary management (up to 10)',
      'Percentage-based distribution (must sum to 100%)',
      'Native SOL distribution',
      'SPL token distribution',
      'Emergency lock/unlock',
      'Owner kill switch',
      'PDA-based security',
      'Event emissions',
      ...(isMultisig ? [`Multisig ownership (${threshold}-of-${signers.length})`, 'Remaining accounts signer validation'] : []),
      ...(isCombinedMode ? [`Multi-religion distribution (${distributionPools.length} pools)`, 'Combined framework support'] : [])
    ],
    distribution: distribution,
    distributionPools: isCombinedMode ? distributionPools.map(p => ({
      ruleType: p.ruleType,
      allocationBps: p.allocationBps,
      allocationPercent: (p.allocationBps / 100).toFixed(2) + '%'
    })) : [],
    combinedMode: isCombinedMode,
    inactivityPeriod: inactivityPeriod,
    gracePeriod: gracePeriod,
    ownership: isMultisig ? { mode: 'multisig', signers, threshold } : { mode: 'single', owner: ownerAddress },
    constants: {
      MIN_INACTIVITY_PERIOD: '24 hours',
      MAX_INACTIVITY_PERIOD: '300 years',
      MIN_GRACE_PERIOD: '24 hours',
      MAX_GRACE_PERIOD: '90 days',
      MAX_BENEFICIARIES: 10,
      MAX_OWNERS: 10
    },
    note: isCombinedMode
      ? `Multi-religion contract: Distribution split across ${distributionPools.length} pools (${distributionPools.map(p => `${p.ruleType}: ${(p.allocationBps/100).toFixed(0)}%`).join(', ')}).`
      : `Single template mode: ${templateDescription}`
  };

  // Generate comprehensive security analysis for Solana
  const securityReport = generateMultiChainSecurityReport(contractCode, {
    distribution,
    ownership: contractInfo.ownership,
    info: contractInfo
  }, 'solana');
  
  // Add security metrics to contractInfo
  const enhancedInfo = {
    ...contractInfo,
    security: securityReport ? {
      score: securityReport.summary.securityScore,
      issues: {
        critical: securityReport.summary.criticalIssues,
        high: securityReport.summary.highIssues,
        medium: securityReport.summary.mediumIssues,
        low: securityReport.summary.lowIssues
      },
      entryPoints: {
        instructions: securityReport.entryPoints?.instructions?.length || 0,
        privileged: securityReport.entryPoints?.privileged?.length || 0,
        external: securityReport.entryPoints?.external?.length || 0
      },
      recommendations: securityReport.recommendations?.slice(0, 3), // Top 3 recommendations
      contractHash: securityReport.contractHash,
      inputValidation: securityIssues
    } : null
  };

  return { 
    code: contractCode, 
    info: enhancedInfo,
    securityReport: securityReport 
  };
}

/**
 * Calculate distribution by COMBINING jurisdiction rules with template rules
 * 
 * The combination logic follows international inheritance law principles:
 * 1. Load jurisdiction rules (forced heirship/legitime as mandatory minimum)
 * 2. Apply the chosen template's distribution logic
 * 3. Ensure forced heirs receive AT LEAST their mandatory minimums
 * 4. The template distributes within the "freely disposable" portion
 */
function calculateDistribution(beneficiaries, template, jurisdiction) {
  // 1. Load jurisdiction rules from knowledge graph
  const jurisdictionRules = loadJurisdictionRules(jurisdiction);
  const forcedHeirship = extractForcedHeirship(jurisdictionRules);
  
  console.log(`[Solana Distribution] Jurisdiction: ${jurisdiction}, Forced Heirship: ${forcedHeirship.hasForcedHeirship ? forcedHeirship.reservedPortion + '%' : 'None'}`);
  console.log(`[Solana Distribution] Template: ${template.type}`);

  // 2. Calculate template-based distribution first
  let templateDistribution = {};
  
  switch (template.type) {
    case 'islamic-mirth':
    case 'islamic-wasiyyah':
    case 'islamic-waqf':
      templateDistribution = calculateIslamicShares(beneficiaries, template.params);
      break;
    case 'jewish':
      templateDistribution = calculateJewishShares(beneficiaries, template.params);
      break;
    case 'christian':
      templateDistribution = calculateChristianShares(beneficiaries, template.params);
      break;
    case 'hindu':
      templateDistribution = calculateHinduShares(beneficiaries, template.params);
      break;
    case 'chinese':
      templateDistribution = calculateChineseShares(beneficiaries, template.params);
      break;
    case 'japanese':
      templateDistribution = calculateJapaneseShares(beneficiaries, template.params);
      break;
    case 'african':
      templateDistribution = calculateAfricanShares(beneficiaries, template.params);
      break;
    case 'indigenous':
      templateDistribution = calculateIndigenousShares(beneficiaries, template.params);
      break;
    case 'civil-law':
      // Civil law template - apply jurisdiction's forced heirship if available
      if (jurisdictionRules && forcedHeirship.hasForcedHeirship) {
        templateDistribution = calculateCivilLawDistribution(beneficiaries, {
          ...template.params,
          reservedPortion: forcedHeirship.reservedPortion
        });
      } else {
        templateDistribution = calculateCivilLawDistribution(beneficiaries, template.params);
      }
      break;
    case 'common-law':
      templateDistribution = calculateCommonLawDistribution(beneficiaries, template.params);
      break;
    default:
      // Default: use provided percentages or equal distribution
      const totalBeneficiaries = beneficiaries.length;
      beneficiaries.forEach((ben) => {
        templateDistribution[ben.address] = ben.percentage 
          ? ben.percentage * 100 // Convert to basis points
          : (10000 / totalBeneficiaries); // Equal distribution
      });
      break;
  }

  // 3. COMBINE: Apply forced heirship as a FLOOR (minimum guarantee)
  if (forcedHeirship.hasForcedHeirship && jurisdictionRules) {
    const combinedDistribution = applyForcedHeirshipFloor(
      templateDistribution, 
      beneficiaries, 
      forcedHeirship,
      jurisdictionRules
    );
    
    console.log(`[Solana Distribution] Combined result (with forced heirship floor):`, combinedDistribution);
    return combinedDistribution;
  }

  console.log(`[Solana Distribution] Template result (no forced heirship adjustment):`, templateDistribution);
  return templateDistribution;
}

/**
 * Apply forced heirship as a minimum floor to the template distribution
 * Ensures protected heirs receive at least their mandatory minimum shares
 */
function applyForcedHeirshipFloor(templateDistribution, beneficiaries, forcedHeirship, jurisdictionRules) {
  const result = { ...templateDistribution };
  
  // Get protected heirs from beneficiaries list
  const protectedRelationships = ['spouse', 'child', 'son', 'daughter', 'parent', 'father', 'mother'];
  const protectedBeneficiaries = beneficiaries.filter(b => 
    protectedRelationships.some(rel => 
      b.relationship?.toLowerCase()?.includes(rel)
    )
  );

  if (protectedBeneficiaries.length === 0) {
    return result;
  }

  // Calculate total share currently going to protected heirs
  let protectedShareTotal = 0;
  protectedBeneficiaries.forEach(b => {
    if (b.address && result[b.address]) {
      protectedShareTotal += result[b.address];
    }
  });

  // Check if forced heirship minimum is met
  const minimumRequired = forcedHeirship.reservedPortion * 100; // Convert to basis points
  
  if (protectedShareTotal >= minimumRequired) {
    return result;
  }

  // Need to adjust: increase protected heirs' shares to meet minimum
  const shortfall = minimumRequired - protectedShareTotal;
  
  // Get non-protected beneficiaries to reduce their shares
  const nonProtectedBeneficiaries = beneficiaries.filter(b => 
    !protectedRelationships.some(rel => 
      b.relationship?.toLowerCase()?.includes(rel)
    )
  );

  // Calculate total non-protected share
  let nonProtectedTotal = 0;
  nonProtectedBeneficiaries.forEach(b => {
    if (b.address && result[b.address]) {
      nonProtectedTotal += result[b.address];
    }
  });

  // Reduce from non-protected beneficiaries proportionally
  nonProtectedBeneficiaries.forEach(b => {
    if (b.address && result[b.address] > 0) {
      const reduction = Math.min(result[b.address], Math.floor((result[b.address] / nonProtectedTotal) * shortfall));
      result[b.address] -= reduction;
    }
  });

  // Add to protected beneficiaries proportionally
  const protectedAddition = shortfall / protectedBeneficiaries.length;
  protectedBeneficiaries.forEach(b => {
    if (b.address) {
      result[b.address] = (result[b.address] || 0) + Math.floor(protectedAddition);
    }
  });

  return result;
}
