import React, { useEffect, useMemo, useState } from 'react';
import { X, Sparkles, AlertCircle } from 'lucide-react';
import { ComputeSavingsService } from '../../services/computeSavings';
import { inputStyle as sharedInputStyle } from './shared';

const REQUIRED_DISCLOSURE_LINES = [
  'I understand the funds I contribute remain in an estate-controlled stablecoin vault that I (or my designated guardians) sign for. HEIR does not custody or control these funds.',
  'I understand this plan is not insured, not a deposit account, not a security, and offers no guaranteed return.',
  'I understand compute is delivered through Shroud confidential AI inference and that Credit Unit pricing may change over time.'
];

export default function CreatePlanModal({ config, estates, user, onClose, onCreated }) {
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const [estateRef, setEstateRef] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const [beneficiaryName, setBeneficiaryName] = useState('');
  const [beneficiaryRelationship, setBeneficiaryRelationship] = useState('child');
  const [beneficiaryBirthDate, setBeneficiaryBirthDate] = useState('');
  const [beneficiaryWallet, setBeneficiaryWallet] = useState('');

  // Only show networks the server actually has an RPC URL for. A network appearing
  // in the registry without a configured RPC means the server cannot read balances
  // or verify contributions on that chain; offering it would create plans that can't
  // be funded or reconciled.
  const usableAssets = useMemo(
    () => (config?.assets || []).filter((a) => a.rpcConfigured),
    [config]
  );
  const networkOptions = useMemo(
    () => Array.from(new Set(usableAssets.map((a) => a.network))),
    [usableAssets]
  );
  const [network, setNetwork] = useState(networkOptions[0] || '');
  const stablecoinOptions = useMemo(
    () => usableAssets.filter((a) => a.network === network),
    [usableAssets, network]
  );
  const [stablecoin, setStablecoin] = useState(null);
  useEffect(() => {
    setStablecoin(stablecoinOptions[0] || null);
  }, [stablecoinOptions]);

  const [vaultAddress, setVaultAddress] = useState('');
  const [deploymentTxHash, setDeploymentTxHash] = useState('');
  const [skipVaultForNow, setSkipVaultForNow] = useState(false);

  const [maturityAge, setMaturityAge] = useState(18);
  const [perRequestCap, setPerRequestCap] = useState(2);
  const [monthlyCap, setMonthlyCap] = useState(50);
  const [earlyWithdrawalAllowed, setEarlyWithdrawalAllowed] = useState(false);

  const [acceptedAll, setAcceptedAll] = useState(false);

  const canSubmit = useMemo(() => {
    if (!estateRef) return false;
    if (!name.trim() || !beneficiaryName.trim()) return false;
    if (!network || !stablecoin) return false;
    if (!skipVaultForNow && !/^0x[a-fA-F0-9]{40}$/.test(vaultAddress)) return false;
    if (!acceptedAll) return false;
    return true;
  }, [estateRef, name, beneficiaryName, network, stablecoin, skipVaultForNow, vaultAddress, acceptedAll]);

  async function handleSubmit() {
    if (!canSubmit) return;
    setSubmitting(true);
    setError(null);
    try {
      const payload = {
        estate: estateRef,
        name: name.trim(),
        description: description.trim() || undefined,
        beneficiary: {
          name: beneficiaryName.trim(),
          relationship: beneficiaryRelationship,
          birthDate: beneficiaryBirthDate
            ? new Date(beneficiaryBirthDate).toISOString()
            : undefined,
          walletAddress: beneficiaryWallet || undefined,
          isMinor: beneficiaryBirthDate
            ? Date.now() - new Date(beneficiaryBirthDate).getTime() <
              18 * 365.25 * 24 * 60 * 60 * 1000
            : undefined
        },
        policy: {
          maturityAge: Number(maturityAge) || undefined,
          perRequestComputeCapUsd: Number(perRequestCap) || undefined,
          monthlyComputeSpendCapUsd: Number(monthlyCap) || undefined,
          earlyWithdrawalAllowed
        },
        compliance: {
          disclosuresVersion: config?.disclosures?.currentVersion || 'csp-2026-01',
          jurisdiction: user?.profile?.jurisdiction || 'US',
          kycRequired: true
        }
      };
      if (!skipVaultForNow && stablecoin) {
        payload.vault = {
          network,
          stablecoinSymbol: stablecoin.symbol,
          stablecoinAddress: stablecoin.address,
          stablecoinDecimals: stablecoin.decimals,
          vaultAddress,
          deploymentTxHash: deploymentTxHash || undefined
        };
      }
      const result = await ComputeSavingsService.createPlan(payload);
      onCreated(result.plan);
    } catch (e) {
      setError(e.message || 'Failed to create plan');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: '1rem'
      }}
    >
      <div
        style={{
          background: 'var(--color-bg)',
          color: 'var(--color-text)',
          border: '1px solid var(--color-border)',
          borderRadius: 16,
          width: '100%',
          maxWidth: 640,
          maxHeight: '90vh',
          overflowY: 'auto',
          padding: '1.5rem'
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1rem'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#cfb53b' }}>
            <Sparkles size={18} /> <strong>Create Compute Savings Plan</strong>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'transparent', border: 'none', color: 'var(--color-text)', cursor: 'pointer' }}
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8, marginBottom: '1rem' }}>
          {[1, 2, 3, 4].map((s) => (
            <div
              key={s}
              style={{
                flex: 1,
                height: 4,
                borderRadius: 4,
                background: s <= step ? '#cfb53b' : 'rgba(207,181,59,0.2)'
              }}
            />
          ))}
        </div>

        {step === 1 && (
          <Step
            title="Choose the estate this plan attaches to"
            subtitle="Compute Savings Plans live inside an existing estate."
          >
            {estates.length === 0 ? (
              <div style={{ padding: '1rem', opacity: 0.8 }}>
                You need an estate first. Create one from the Dashboard, then come back.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {estates.map((e) => {
                  const isSel =
                    estateRef &&
                    ((estateRef.vaultId && estateRef.vaultId === e.vaultId) ||
                      (estateRef.contractAddress && estateRef.contractAddress === e.contractAddress));
                  return (
                    <button
                      key={`${e.kind}-${e.vaultId || e.contractAddress}`}
                      onClick={() =>
                        setEstateRef({
                          vaultId: e.vaultId || undefined,
                          contractAddress: e.contractAddress || undefined,
                          network: e.network || undefined,
                          label: e.name
                        })
                      }
                      style={{
                        textAlign: 'left',
                        background: isSel ? 'rgba(207,181,59,0.12)' : 'var(--color-surface)',
                        border: isSel ? '2px solid #cfb53b' : '1px solid var(--color-border)',
                        borderRadius: 12,
                        padding: '0.75rem 0.85rem',
                        color: 'var(--color-text)',
                        cursor: 'pointer'
                      }}
                    >
                      <div style={{ fontWeight: 600 }}>{e.name}</div>
                      <div style={{ fontSize: 12, opacity: 0.65 }}>
                        {e.kind === 'deployed'
                          ? `Deployed · ${e.contractAddress}`
                          : `Draft · ${e.vaultId}`}
                        {e.network ? ` · ${e.network}` : ''}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
            <Footer
              onBack={onClose}
              backLabel="Cancel"
              onNext={() => setStep(2)}
              canNext={!!estateRef}
            />
          </Step>
        )}

        {step === 2 && (
          <Step title="Plan basics" subtitle="Name the plan and identify the beneficiary.">
            <Field label="Plan name">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Naomi's Compute Reserve"
                style={inputStyle}
              />
            </Field>
            <Field label="Description (optional)">
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                style={{ ...inputStyle, resize: 'vertical' }}
              />
            </Field>
            <Field label="Beneficiary name">
              <input
                value={beneficiaryName}
                onChange={(e) => setBeneficiaryName(e.target.value)}
                placeholder="Beneficiary full name"
                style={inputStyle}
              />
            </Field>
            <Field label="Relationship">
              <select
                value={beneficiaryRelationship}
                onChange={(e) => setBeneficiaryRelationship(e.target.value)}
                style={inputStyle}
              >
                <option value="child">Child</option>
                <option value="grandchild">Grandchild</option>
                <option value="niece_nephew">Niece/Nephew</option>
                <option value="ward">Legal ward</option>
                <option value="other">Other</option>
              </select>
            </Field>
            <Field label="Beneficiary birth date (optional)">
              <input
                type="date"
                value={beneficiaryBirthDate}
                onChange={(e) => setBeneficiaryBirthDate(e.target.value)}
                style={inputStyle}
              />
            </Field>
            <Field label="Beneficiary wallet (optional)">
              <input
                value={beneficiaryWallet}
                onChange={(e) => setBeneficiaryWallet(e.target.value)}
                placeholder="0x..."
                style={inputStyle}
              />
            </Field>
            <Footer
              onBack={() => setStep(1)}
              onNext={() => setStep(3)}
              canNext={Boolean(name.trim() && beneficiaryName.trim())}
            />
          </Step>
        )}

        {step === 3 && (
          <Step title="Vault and policy" subtitle="Choose the stablecoin vault and policy guardrails.">
            {networkOptions.length === 0 && (
              <div
                style={{
                  background: 'rgba(255,107,107,0.1)',
                  border: '1px solid rgba(255,107,107,0.3)',
                  borderRadius: 10,
                  padding: '0.75rem',
                  marginBottom: 12,
                  color: '#ff6b6b'
                }}
              >
                No networks have RPC endpoints configured on the server. Ask an
                administrator to set the relevant <code>EVM_RPC_URL_*</code> env vars
                before creating a plan.
              </div>
            )}
            <Field label="Network">
              <select value={network} onChange={(e) => setNetwork(e.target.value)} style={inputStyle}>
                {networkOptions.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Stablecoin">
              <select
                value={stablecoin?.symbol || ''}
                onChange={(e) => {
                  const found = stablecoinOptions.find((s) => s.symbol === e.target.value);
                  setStablecoin(found || null);
                }}
                style={inputStyle}
              >
                {stablecoinOptions.map((s) => (
                  <option key={s.symbol} value={s.symbol}>
                    {s.symbol} ({s.address.slice(0, 6)}…{s.address.slice(-4)})
                  </option>
                ))}
              </select>
            </Field>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                opacity: 0.85,
                marginBottom: 10
              }}
            >
              <input
                type="checkbox"
                checked={skipVaultForNow}
                onChange={(e) => setSkipVaultForNow(e.target.checked)}
              />
              <span>I'll attach the vault address later</span>
            </label>
            {!skipVaultForNow && (
              <>
                <Field label="Vault address (controlled by you or your guardians)">
                  <input
                    value={vaultAddress}
                    onChange={(e) => setVaultAddress(e.target.value)}
                    placeholder="0x..."
                    style={inputStyle}
                  />
                </Field>
                <Field label="Vault deployment tx (optional)">
                  <input
                    value={deploymentTxHash}
                    onChange={(e) => setDeploymentTxHash(e.target.value)}
                    placeholder="0x..."
                    style={inputStyle}
                  />
                </Field>
              </>
            )}
            <Field label="Maturity age">
              <input
                type="number"
                min={0}
                max={99}
                value={maturityAge}
                onChange={(e) => setMaturityAge(e.target.value)}
                style={inputStyle}
              />
            </Field>
            <Field label="Per-request compute cap (USD)">
              <input
                type="number"
                min={0}
                value={perRequestCap}
                onChange={(e) => setPerRequestCap(e.target.value)}
                style={inputStyle}
              />
            </Field>
            <Field label="Monthly compute cap (USD)">
              <input
                type="number"
                min={0}
                value={monthlyCap}
                onChange={(e) => setMonthlyCap(e.target.value)}
                style={inputStyle}
              />
            </Field>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, opacity: 0.85 }}>
              <input
                type="checkbox"
                checked={earlyWithdrawalAllowed}
                onChange={(e) => setEarlyWithdrawalAllowed(e.target.checked)}
              />
              <span>Allow withdrawals before maturity (with guardian approvals)</span>
            </label>
            <Footer onBack={() => setStep(2)} onNext={() => setStep(4)} canNext={!!network && !!stablecoin && (skipVaultForNow || /^0x[a-fA-F0-9]{40}$/.test(vaultAddress))} />
          </Step>
        )}

        {step === 4 && (
          <Step title="Review and accept disclosures" subtitle="Read carefully before continuing.">
            <ul style={{ paddingLeft: '1.1rem', fontSize: 14, lineHeight: 1.55 }}>
              {REQUIRED_DISCLOSURE_LINES.map((line) => (
                <li key={line} style={{ marginBottom: 8 }}>
                  {line}
                </li>
              ))}
            </ul>
            <label
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 8,
                marginTop: '0.5rem',
                background: 'rgba(207,181,59,0.08)',
                padding: '0.75rem',
                borderRadius: 10
              }}
            >
              <input
                type="checkbox"
                checked={acceptedAll}
                onChange={(e) => setAcceptedAll(e.target.checked)}
              />
              <span style={{ fontSize: 14 }}>
                I have read and accept the disclosures above (version {config?.disclosures?.currentVersion}).
              </span>
            </label>

            {error && (
              <div
                style={{
                  marginTop: '1rem',
                  background: 'rgba(255,107,107,0.1)',
                  border: '1px solid rgba(255,107,107,0.3)',
                  borderRadius: 10,
                  padding: '0.75rem',
                  color: '#ff6b6b',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8
                }}
              >
                <AlertCircle size={16} /> {error}
              </div>
            )}

            <Footer
              onBack={() => setStep(3)}
              onNext={handleSubmit}
              nextLabel={submitting ? 'Creating…' : 'Create plan'}
              canNext={canSubmit && !submitting}
            />
          </Step>
        )}
      </div>
    </div>
  );
}

// CreatePlanModal uses surface-coloured inputs for visual contrast against the modal backdrop;
// share the rest of the styling with PlanDetail via ./shared.
const inputStyle = { ...sharedInputStyle, padding: '0.6rem 0.75rem', background: 'var(--color-surface)' };

function Field({ label, children }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ fontSize: 12, opacity: 0.7, marginBottom: 4 }}>{label}</div>
      {children}
    </div>
  );
}

function Step({ title, subtitle, children }) {
  return (
    <div>
      <h3 style={{ marginBottom: 4 }}>{title}</h3>
      {subtitle && <div style={{ opacity: 0.7, fontSize: 13, marginBottom: '1rem' }}>{subtitle}</div>}
      {children}
    </div>
  );
}

function Footer({ onBack, backLabel = 'Back', onNext, nextLabel = 'Continue', canNext }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1.25rem' }}>
      <button
        onClick={onBack}
        style={{
          background: 'transparent',
          border: '1px solid var(--color-border)',
          color: 'var(--color-text)',
          padding: '0.55rem 1rem',
          borderRadius: 999,
          cursor: 'pointer'
        }}
      >
        {backLabel}
      </button>
      <button
        onClick={onNext}
        disabled={!canNext}
        style={{
          background: canNext ? 'linear-gradient(135deg, #cfb53b 0%, #a08c2c 100%)' : 'rgba(207,181,59,0.3)',
          color: '#000',
          border: 'none',
          padding: '0.55rem 1.2rem',
          borderRadius: 999,
          fontWeight: 700,
          cursor: canNext ? 'pointer' : 'not-allowed'
        }}
      >
        {nextLabel}
      </button>
    </div>
  );
}
