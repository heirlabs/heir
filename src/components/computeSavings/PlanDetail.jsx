import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  RefreshCw,
  Wallet,
  Cpu,
  Activity,
  Shield,
  AlertCircle,
  CheckCircle2,
  Plus
} from 'lucide-react';
import { ComputeSavingsService } from '../../services/computeSavings';
import {
  formatUsd,
  shortAddr,
  STATUS_LABELS,
  APPROVAL_STATUS_COLORS,
  panelStyle,
  errorBannerStyle,
  inputStyle,
  primaryButtonStyle,
  ghostButtonStyle
} from './shared';

export default function PlanDetail({ planId, config, onUpdated }) {
  const [plan, setPlan] = useState(null);
  const [ledger, setLedger] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState('overview');

  const refresh = useCallback(
    async ({ refreshChain = false } = {}) => {
      setLoading(true);
      setError(null);
      try {
        const [planResp, ledgerResp] = await Promise.all([
          ComputeSavingsService.getPlan(planId, { refresh: refreshChain }),
          ComputeSavingsService.listLedger(planId, { limit: 50 })
        ]);
        setPlan(planResp.plan);
        setLedger(ledgerResp.ledger || []);
      } catch (e) {
        setError(e.message || 'Failed to load plan');
      } finally {
        setLoading(false);
      }
    },
    [planId]
  );

  useEffect(() => {
    refresh();
  }, [refresh]);

  if (loading && !plan) {
    return (
      <div style={panelStyle}>
        <RefreshCw size={20} color="#cfb53b" style={{ animation: 'spin 1s linear infinite' }} />
        <div style={{ marginTop: 8, opacity: 0.7 }}>Loading plan...</div>
        <style>{'@keyframes spin{to{transform:rotate(360deg)}}'}</style>
      </div>
    );
  }
  if (!plan) {
    return (
      <div style={panelStyle}>
        <AlertCircle size={20} color="#ff6b6b" /> Plan not found.
      </div>
    );
  }

  const statusLabel = STATUS_LABELS[plan.status] || plan.status;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div
        style={{
          ...panelStyle,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
          flexWrap: 'wrap'
        }}
      >
        <div>
          <h2 style={{ margin: 0 }}>{plan.name}</h2>
          <div style={{ opacity: 0.7, marginTop: 4 }}>
            For {plan.beneficiary?.name}
            {plan.beneficiary?.relationship ? ` (${plan.beneficiary.relationship})` : ''} · {statusLabel}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={() => refresh({ refreshChain: true })} style={ghostButtonStyle}>
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {error && (
        <div style={errorBannerStyle}>
          <AlertCircle size={16} /> {error}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
        <Stat icon={<Shield size={16} />} label="Vault value" value={formatUsd(plan.financials?.currentVaultBalanceUsd)} />
        <Stat icon={<Wallet size={16} />} label="Principal contributed" value={formatUsd(plan.financials?.principalContributedUsd)} />
        <Stat icon={<Cpu size={16} />} label="Reserved CU" value={(plan.shroud?.cuBalanceCache || 0).toLocaleString()} />
        <Stat icon={<Activity size={16} />} label="Compute spent" value={formatUsd(plan.financials?.computeSpentUsd)} />
      </div>

      <div style={panelStyle}>
        <div style={{ display: 'flex', gap: 8, marginBottom: '1rem', flexWrap: 'wrap' }}>
          {['overview', 'funding', 'compute', 'withdrawals', 'guardians', 'approvals', 'lifecycle', 'ledger'].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              style={{
                background: tab === t ? '#cfb53b' : 'transparent',
                color: tab === t ? '#000' : 'var(--color-text)',
                border: '1px solid var(--color-border)',
                padding: '0.4rem 0.85rem',
                borderRadius: 999,
                cursor: 'pointer',
                fontWeight: 600,
                textTransform: 'capitalize'
              }}
            >
              {t}
            </button>
          ))}
        </div>

        {tab === 'overview' && <OverviewPanel plan={plan} onUpdated={() => { refresh(); onUpdated?.(); }} setBusy={setBusy} busy={busy} setError={setError} config={config} />}
        {tab === 'funding' && <FundingPanel plan={plan} onUpdated={() => { refresh(); onUpdated?.(); }} setBusy={setBusy} busy={busy} setError={setError} />}
        {tab === 'compute' && <ComputePanel plan={plan} onUpdated={() => { refresh(); onUpdated?.(); }} setBusy={setBusy} busy={busy} setError={setError} config={config} />}
        {tab === 'withdrawals' && <WithdrawalsPanel plan={plan} ledger={ledger} onUpdated={() => { refresh(); onUpdated?.(); }} setBusy={setBusy} busy={busy} setError={setError} />}
        {tab === 'guardians' && <GuardiansPanel plan={plan} onUpdated={() => { refresh(); onUpdated?.(); }} setBusy={setBusy} busy={busy} setError={setError} />}
        {tab === 'approvals' && <ApprovalsPanel plan={plan} onUpdated={() => { refresh(); onUpdated?.(); }} setBusy={setBusy} busy={busy} setError={setError} />}
        {tab === 'lifecycle' && <LifecyclePanel plan={plan} onUpdated={() => { refresh(); onUpdated?.(); }} setBusy={setBusy} busy={busy} setError={setError} />}
        {tab === 'ledger' && <LedgerPanel ledger={ledger} />}
      </div>
    </div>
  );
}

function Stat({ icon, label, value }) {
  return (
    <div style={panelStyle}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#cfb53b', fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.5 }}>
        {icon} {label}
      </div>
      <div style={{ fontSize: 22, fontWeight: 700, marginTop: 4 }}>{value}</div>
    </div>
  );
}

function OverviewPanel({ plan, onUpdated, setBusy, busy, setError }) {
  async function attachVaultLater(payload) {
    setBusy(true);
    setError(null);
    try {
      await ComputeSavingsService.attachVault(plan._id, payload);
      onUpdated();
    } catch (e) {
      setError(e.message || 'Failed to attach vault');
    } finally {
      setBusy(false);
    }
  }
  async function refreshKyc() {
    setBusy(true);
    setError(null);
    try {
      await ComputeSavingsService.refreshKyc(plan._id);
      onUpdated();
    } catch (e) {
      setError(e.message || 'Failed to refresh KYC');
    } finally {
      setBusy(false);
    }
  }
  const needsKyc =
    plan.compliance?.kycRequired && plan.compliance?.kycStatusSnapshot !== 'approved';
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <Row label="Estate" value={plan.estate?.label || plan.estate?.contractAddress || plan.estate?.vaultId} />
      <Row label="Beneficiary" value={`${plan.beneficiary?.name} (${plan.beneficiary?.relationship || '—'})`} />
      <Row
        label="Vault address"
        value={plan.vault?.vaultAddress ? shortAddr(plan.vault.vaultAddress) : 'Not attached'}
      />
      <Row label="Stablecoin" value={plan.vault?.stablecoinSymbol ? `${plan.vault.stablecoinSymbol} on ${plan.vault.network}` : '—'} />
      <Row label="Maturity age" value={plan.policy?.maturityAge ?? '—'} />
      <Row label="Per-request cap" value={plan.policy?.perRequestComputeCapUsd ? formatUsd(plan.policy.perRequestComputeCapUsd) : '—'} />
      <Row label="Monthly cap" value={plan.policy?.monthlyComputeSpendCapUsd ? formatUsd(plan.policy.monthlyComputeSpendCapUsd) : '—'} />
      <Row label="KYC status" value={plan.compliance?.kycStatusSnapshot || '—'} />
      <Row label="Disclosures" value={`v${plan.compliance?.disclosuresVersion || '—'}`} />
      {needsKyc && (
        <div style={{ ...panelStyle, background: 'rgba(255,165,0,0.06)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div>
              <strong style={{ color: '#ffa500' }}>KYC pending</strong>
              <p style={{ opacity: 0.7, fontSize: 13, margin: '4px 0 0' }}>
                Compute reservations and inference are blocked until the plan owner completes KYC. Refresh after approval.
              </p>
            </div>
            <button onClick={refreshKyc} disabled={busy} style={primaryButtonStyle}>
              {busy ? 'Refreshing…' : 'Refresh KYC status'}
            </button>
          </div>
        </div>
      )}
      {!plan.vault?.vaultAddress && (
        <AttachVaultInline plan={plan} onSubmit={attachVaultLater} busy={busy} />
      )}
    </div>
  );
}

function AttachVaultInline({ plan, onSubmit, busy }) {
  const [vaultAddress, setVaultAddress] = useState('');
  const [deploymentTxHash, setDeploymentTxHash] = useState('');
  const networkOptions = useMemo(() => {
    const set = new Set();
    if (plan.estate?.network) set.add(plan.estate.network);
    set.add('ethereum');
    set.add('base');
    set.add('polygon');
    return Array.from(set);
  }, [plan]);
  const [network, setNetwork] = useState(plan.estate?.network || 'ethereum');
  const [stablecoinSymbol, setStablecoinSymbol] = useState('USDC');
  const [stablecoinAddress, setStablecoinAddress] = useState('');

  const canSubmit = /^0x[a-fA-F0-9]{40}$/.test(vaultAddress) && /^0x[a-fA-F0-9]{40}$/.test(stablecoinAddress);

  return (
    <div style={{ ...panelStyle, marginTop: '0.5rem' }}>
      <strong>Attach a stablecoin vault</strong>
      <p style={{ opacity: 0.7, fontSize: 13, marginTop: 4 }}>
        Provide the vault address you (or your guardians) control. HEIR never holds this key.
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <Field label="Network">
          <select value={network} onChange={(e) => setNetwork(e.target.value)} style={inputStyle}>
            {networkOptions.map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </Field>
        <Field label="Stablecoin symbol">
          <select value={stablecoinSymbol} onChange={(e) => setStablecoinSymbol(e.target.value)} style={inputStyle}>
            <option value="USDC">USDC</option>
            <option value="USDT">USDT</option>
            <option value="DAI">DAI</option>
            <option value="PYUSD">PYUSD</option>
          </select>
        </Field>
        <Field label="Stablecoin address">
          <input value={stablecoinAddress} onChange={(e) => setStablecoinAddress(e.target.value)} placeholder="0x..." style={inputStyle} />
        </Field>
        <Field label="Vault address">
          <input value={vaultAddress} onChange={(e) => setVaultAddress(e.target.value)} placeholder="0x..." style={inputStyle} />
        </Field>
        <Field label="Deployment tx (optional)">
          <input value={deploymentTxHash} onChange={(e) => setDeploymentTxHash(e.target.value)} placeholder="0x..." style={inputStyle} />
        </Field>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
        <button
          disabled={!canSubmit || busy}
          onClick={() =>
            onSubmit({
              network,
              stablecoinSymbol,
              stablecoinAddress: stablecoinAddress.toLowerCase(),
              vaultAddress: vaultAddress.toLowerCase(),
              deploymentTxHash: deploymentTxHash || undefined
            })
          }
          style={{
            ...primaryButtonStyle,
            opacity: !canSubmit || busy ? 0.5 : 1,
            cursor: !canSubmit || busy ? 'not-allowed' : 'pointer'
          }}
        >
          {busy ? 'Attaching…' : 'Attach vault'}
        </button>
      </div>
    </div>
  );
}

function FundingPanel({ plan, onUpdated, setBusy, busy, setError }) {
  const [txHash, setTxHash] = useState('');
  const [fromAddress, setFromAddress] = useState('');
  const [confirmations, setConfirmations] = useState(1);
  const [lastResult, setLastResult] = useState(null);

  if (!plan.vault?.vaultAddress) {
    return <p style={{ opacity: 0.75 }}>Attach a vault address from the Overview tab before funding.</p>;
  }

  async function handleVerify() {
    setBusy(true);
    setError(null);
    setLastResult(null);
    try {
      const result = await ComputeSavingsService.verifyContribution(plan._id, {
        txHash,
        expectedFromAddress: fromAddress || undefined,
        minConfirmations: Number(confirmations) || 1
      });
      setLastResult(result);
      setTxHash('');
      onUpdated();
    } catch (e) {
      setError(e.message || 'Failed to verify contribution');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ background: 'rgba(207,181,59,0.05)', borderRadius: 12, padding: '0.85rem' }}>
        <div style={{ fontSize: 12, opacity: 0.7, marginBottom: 4 }}>Send {plan.vault.stablecoinSymbol} on {plan.vault.network} to:</div>
        <code style={{ wordBreak: 'break-all', fontSize: 13 }}>{plan.vault.vaultAddress}</code>
      </div>
      <Field label="Transaction hash">
        <input value={txHash} onChange={(e) => setTxHash(e.target.value)} placeholder="0x..." style={inputStyle} />
      </Field>
      <Field label="Expected sender (optional)">
        <input value={fromAddress} onChange={(e) => setFromAddress(e.target.value)} placeholder="0x..." style={inputStyle} />
      </Field>
      <Field label="Minimum confirmations">
        <input type="number" min={1} max={50} value={confirmations} onChange={(e) => setConfirmations(e.target.value)} style={inputStyle} />
      </Field>
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button
          onClick={handleVerify}
          disabled={busy || !/^0x[a-fA-F0-9]{64}$/.test(txHash)}
          style={{
            ...primaryButtonStyle,
            opacity: busy || !/^0x[a-fA-F0-9]{64}$/.test(txHash) ? 0.5 : 1
          }}
        >
          {busy ? 'Verifying…' : 'Verify contribution'}
        </button>
      </div>
      {lastResult && (
        <div style={{ ...panelStyle, borderColor: '#4caf50' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#4caf50' }}>
            <CheckCircle2 size={16} /> Contribution recorded
          </div>
          <div style={{ marginTop: 6, fontSize: 13, opacity: 0.85 }}>
            Amount: {formatUsd(lastResult.entry?.amountUsd)} · Tx: {shortAddr(lastResult.entry?.txHash)} · Confirmations: {lastResult.entry?.confirmations}
          </div>
        </div>
      )}
    </div>
  );
}

function ComputePanel({ plan, onUpdated, setBusy, busy, setError, config }) {
  const [amountUsd, setAmountUsd] = useState(10);
  const [quote, setQuote] = useState(null);
  const [model, setModel] = useState('Qwen/Qwen3-32B');
  const [prompt, setPrompt] = useState('Write a one-paragraph note for my child about persistence.');
  const [completion, setCompletion] = useState(null);
  const [monthly, setMonthly] = useState(null);

  useEffect(() => {
    let cancelled = false;
    ComputeSavingsService.getMonthlyUsage(plan._id)
      .then((r) => {
        if (!cancelled) setMonthly(r);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [plan._id, plan.financials?.computeSpentUsd]);

  async function handleQuote() {
    setBusy(true);
    setError(null);
    try {
      const r = await ComputeSavingsService.quoteShroudCu(plan._id, Number(amountUsd));
      setQuote(r.quote);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function handleReserve() {
    setBusy(true);
    setError(null);
    try {
      await ComputeSavingsService.purchaseShroudCu(plan._id, {
        amountUsd: Number(amountUsd),
        cuQuoted: quote?.cuQuoted
      });
      onUpdated();
      setQuote(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function handleRunInference() {
    setBusy(true);
    setError(null);
    setCompletion(null);
    try {
      const r = await ComputeSavingsService.runShroudInference(plan._id, {
        model,
        messages: [{ role: 'user', content: prompt }],
        maxTokens: 256
      });
      setCompletion(r.completion);
      onUpdated();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const shroudReady = config?.shroud?.available;
  const monthlyCap = monthly?.monthlyCapUsd;
  const monthlyPct = monthlyCap && monthlyCap > 0
    ? Math.min(100, Math.round(((monthly?.monthSpentUsd || 0) / monthlyCap) * 100))
    : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {monthly && (
        <div style={{ ...panelStyle }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <strong>Monthly compute spend</strong>
            <span style={{ fontSize: 13, opacity: 0.75 }}>
              {formatUsd(monthly.monthSpentUsd)}{monthlyCap ? ` of ${formatUsd(monthlyCap)} cap` : ' (no cap set)'}
            </span>
          </div>
          {monthlyPct !== null && (
            <div style={{ background: 'rgba(207,181,59,0.15)', borderRadius: 8, height: 8, overflow: 'hidden' }}>
              <div style={{
                width: `${monthlyPct}%`,
                background: monthlyPct >= 90 ? '#ff6b6b' : monthlyPct >= 70 ? '#ffa500' : '#4caf50',
                height: '100%'
              }} />
            </div>
          )}
        </div>
      )}
      <div style={{ ...panelStyle }}>
        <strong>Reserve compute</strong>
        <p style={{ opacity: 0.7, fontSize: 13, marginTop: 4 }}>
          Convert vault value into Shroud Credit Units. CU prices are an estimate (USD/CU: {config?.shroud?.usdPerCu}); reconcile from your Shroud workspace.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <Field label="Amount (USD)">
            <input type="number" min={1} value={amountUsd} onChange={(e) => setAmountUsd(e.target.value)} style={inputStyle} />
          </Field>
          <Field label="Quote">
            <div style={{ ...inputStyle, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              {quote ? `${quote.cuQuoted} CU` : '—'}
              <button onClick={handleQuote} disabled={busy} style={ghostButtonStyle}>Get quote</button>
            </div>
          </Field>
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
          <button
            onClick={handleReserve}
            disabled={busy || !quote}
            style={{ ...primaryButtonStyle, opacity: busy || !quote ? 0.5 : 1 }}
          >
            <Plus size={14} /> Reserve {quote ? `${quote.cuQuoted} CU` : 'CU'}
          </button>
        </div>
      </div>

      <div style={{ ...panelStyle }}>
        <strong>Try a confidential inference</strong>
        <p style={{ opacity: 0.7, fontSize: 13, marginTop: 4 }}>
          Inference runs through Shroud's confidential AI gateway and is metered against the plan's reserved CU.
        </p>
        {!shroudReady && (
          <div style={{ ...errorBannerStyle, marginBottom: 8 }}>
            <AlertCircle size={16} /> Shroud is not configured on this server (SHROUD_API_KEY missing).
          </div>
        )}
        <Field label="Model">
          <input value={model} onChange={(e) => setModel(e.target.value)} style={inputStyle} />
        </Field>
        <Field label="Prompt">
          <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={3} style={{ ...inputStyle, resize: 'vertical' }} />
        </Field>
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            onClick={handleRunInference}
            disabled={busy || !shroudReady}
            style={{ ...primaryButtonStyle, opacity: busy || !shroudReady ? 0.5 : 1 }}
          >
            Run inference
          </button>
        </div>
        {completion && (
          <div style={{ ...panelStyle, marginTop: 12, background: 'rgba(207,181,59,0.05)' }}>
            <div style={{ fontSize: 12, opacity: 0.7, marginBottom: 6 }}>
              {completion.model} · {completion.usage?.totalTokens || 0} tokens · ~{completion.cuEstimated} CU · ~{formatUsd(completion.usdEstimated)}
            </div>
            <div style={{ whiteSpace: 'pre-wrap', fontSize: 14 }}>
              {completion.message?.content || '(no content)'}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function WithdrawalsPanel({ plan, ledger, onUpdated, setBusy, busy, setError }) {
  const [destination, setDestination] = useState('');
  const [amountUsd, setAmountUsd] = useState(0);
  const [reason, setReason] = useState('');
  const [prepared, setPrepared] = useState(null);
  const [confirmTx, setConfirmTx] = useState('');

  if (!plan.vault?.vaultAddress) {
    return <p style={{ opacity: 0.75 }}>Attach a vault before requesting withdrawals.</p>;
  }
  if (!plan.policy?.earlyWithdrawalAllowed) {
    return (
      <div style={errorBannerStyle}>
        <AlertCircle size={16} /> This plan does not allow early withdrawals before maturity.
      </div>
    );
  }

  const decimals = plan.vault.stablecoinDecimals || 6;
  const amountRaw = (() => {
    if (!amountUsd || Number(amountUsd) <= 0) return null;
    try {
      const fixed = Number(amountUsd).toFixed(decimals);
      const [intPart, fracPartRaw = ''] = fixed.split('.');
      const fracPart = fracPartRaw.padEnd(decimals, '0');
      return BigInt(intPart + fracPart).toString();
    } catch {
      return null;
    }
  })();

  async function handlePrepare() {
    setBusy(true);
    setError(null);
    try {
      const r = await ComputeSavingsService.prepareWithdrawal(plan._id, {
        destinationAddress: destination,
        amountRaw,
        reason: reason || undefined
      });
      setPrepared(r);
      onUpdated();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function handleConfirm() {
    setBusy(true);
    setError(null);
    try {
      await ComputeSavingsService.confirmWithdrawal(plan._id, prepared.entry._id, confirmTx);
      setPrepared(null);
      setConfirmTx('');
      onUpdated();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const pendingPrepared = ledger.filter((e) => e.type === 'withdrawal_prepared' && e.status === 'pending');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <Field label="Destination address">
        <input value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="0x..." style={inputStyle} />
      </Field>
      <Field label="Amount (USD, 1:1 stablecoin assumption)">
        <input type="number" min={0} value={amountUsd} onChange={(e) => setAmountUsd(e.target.value)} style={inputStyle} />
      </Field>
      <Field label="Reason (optional)">
        <input value={reason} onChange={(e) => setReason(e.target.value)} style={inputStyle} />
      </Field>
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button
          onClick={handlePrepare}
          disabled={busy || !amountRaw || !/^0x[a-fA-F0-9]{40}$/.test(destination)}
          style={{ ...primaryButtonStyle, opacity: busy || !amountRaw ? 0.5 : 1 }}
        >
          Prepare withdrawal
        </button>
      </div>
      {prepared && (
        <div style={panelStyle}>
          <strong>Unsigned transaction</strong>
          <p style={{ opacity: 0.7, fontSize: 13, marginTop: 4 }}>
            Submit this from the vault address (EOA or multisig). After it confirms on-chain, paste the tx hash below to settle the ledger.
          </p>
          <pre style={{
            background: 'var(--color-bg)',
            padding: 10,
            borderRadius: 8,
            fontSize: 12,
            overflow: 'auto'
          }}>
            {JSON.stringify(prepared.preparedTx, null, 2)}
          </pre>
          <Field label="Submitted tx hash">
            <input value={confirmTx} onChange={(e) => setConfirmTx(e.target.value)} placeholder="0x..." style={inputStyle} />
          </Field>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              onClick={handleConfirm}
              disabled={busy || !/^0x[a-fA-F0-9]{64}$/.test(confirmTx)}
              style={{ ...primaryButtonStyle, opacity: busy || !/^0x[a-fA-F0-9]{64}$/.test(confirmTx) ? 0.5 : 1 }}
            >
              Confirm settlement
            </button>
          </div>
        </div>
      )}
      {pendingPrepared.length > 0 && !prepared && (
        <div style={{ ...panelStyle, background: 'rgba(255,165,0,0.05)' }}>
          <strong>Pending prepared withdrawals</strong>
          <div style={{ fontSize: 13, opacity: 0.75, marginTop: 4 }}>
            {pendingPrepared.length} withdrawal(s) awaiting on-chain confirmation. Use the History tab to view ledger entries.
          </div>
        </div>
      )}
    </div>
  );
}

function LedgerPanel({ ledger }) {
  if (!ledger.length) {
    return <p style={{ opacity: 0.7 }}>No ledger entries yet.</p>;
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {ledger.map((entry) => (
        <div key={entry._id} style={{ ...panelStyle, padding: '0.75rem 1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 600 }}>{entry.type.replace(/_/g, ' ')}</div>
              <div style={{ fontSize: 12, opacity: 0.7 }}>
                {new Date(entry.createdAt).toLocaleString()} · {entry.status}
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: entry.direction === 'debit' ? '#ff6b6b' : entry.direction === 'credit' ? '#4caf50' : '#cfb53b' }}>
                {entry.direction === 'debit' ? '-' : entry.direction === 'credit' ? '+' : ''}
                {formatUsd(entry.amountUsd)}
              </div>
              {entry.txHash && (
                <div style={{ fontSize: 12, opacity: 0.7 }}>
                  <span>tx </span>
                  <code>{shortAddr(entry.txHash)}</code>
                </div>
              )}
            </div>
          </div>
          {entry.description && (
            <div style={{ fontSize: 12, opacity: 0.75, marginTop: 4 }}>{entry.description}</div>
          )}
        </div>
      ))}
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--color-border)', padding: '0.5rem 0' }}>
      <span style={{ opacity: 0.7 }}>{label}</span>
      <span style={{ fontWeight: 500 }}>{value}</span>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ fontSize: 12, opacity: 0.7, marginBottom: 4 }}>{label}</div>
      {children}
    </div>
  );
}

function ApprovalStatusBadge({ status }) {
  const c = APPROVAL_STATUS_COLORS[status] || APPROVAL_STATUS_COLORS.pending;
  return (
    <span
      style={{
        background: c.bg,
        color: c.fg,
        padding: '0.2rem 0.6rem',
        borderRadius: 999,
        fontSize: 12,
        fontWeight: 600,
        textTransform: 'uppercase'
      }}
    >
      {status}
    </span>
  );
}

function GuardiansPanel({ plan, onUpdated, setBusy, busy, setError }) {
  const [draft, setDraft] = useState(
    plan.guardians?.length
      ? plan.guardians.map((g) => ({
          userId: g.userId || '',
          name: g.name || '',
          email: g.email || '',
          role: g.role || 'co_guardian',
          acceptedAt: g.acceptedAt || null
        }))
      : []
  );

  function update(i, patch) {
    setDraft((prev) => prev.map((g, idx) => (idx === i ? { ...g, ...patch } : g)));
  }
  function add() {
    setDraft((prev) => [...prev, { userId: '', name: '', email: '', role: 'co_guardian' }]);
  }
  function remove(i) {
    setDraft((prev) => prev.filter((_, idx) => idx !== i));
  }
  async function save() {
    setBusy(true);
    setError(null);
    try {
      const payload = draft.map((g) => ({
        userId: g.userId || undefined,
        name: g.name,
        email: g.email || undefined,
        role: g.role,
        acceptedAt: g.acceptedAt || undefined
      }));
      await ComputeSavingsService.setGuardians(plan._id, payload);
      onUpdated();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <p style={{ opacity: 0.75, fontSize: 13 }}>
        Guardians can co-approve sensitive operations. A guardian must have an HEIR user id and be marked as accepted to count toward approval thresholds.
      </p>
      {draft.length === 0 && <p style={{ opacity: 0.6 }}>No guardians yet.</p>}
      {draft.map((g, i) => (
        <div key={i} style={panelStyle}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <Field label="Name">
              <input value={g.name} onChange={(e) => update(i, { name: e.target.value })} style={inputStyle} />
            </Field>
            <Field label="Email">
              <input value={g.email} onChange={(e) => update(i, { email: e.target.value })} style={inputStyle} />
            </Field>
            <Field label="HEIR user id (optional, required to vote)">
              <input value={g.userId} onChange={(e) => update(i, { userId: e.target.value })} placeholder="24-char ObjectId" style={inputStyle} />
            </Field>
            <Field label="Role">
              <select value={g.role} onChange={(e) => update(i, { role: e.target.value })} style={inputStyle}>
                <option value="co_guardian">co-guardian</option>
                <option value="primary">primary</option>
                <option value="successor">successor</option>
              </select>
            </Field>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <label style={{ display: 'inline-flex', gap: 8, alignItems: 'center', fontSize: 13, opacity: 0.85 }}>
              <input
                type="checkbox"
                checked={!!g.acceptedAt}
                onChange={(e) => update(i, { acceptedAt: e.target.checked ? new Date().toISOString() : null })}
              />
              Accepted invitation
            </label>
            <button onClick={() => remove(i)} style={ghostButtonStyle}>Remove</button>
          </div>
        </div>
      ))}
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <button onClick={add} style={ghostButtonStyle}><Plus size={14} /> Add guardian</button>
        <button onClick={save} disabled={busy} style={{ ...primaryButtonStyle, opacity: busy ? 0.5 : 1 }}>
          {busy ? 'Saving…' : 'Save guardians'}
        </button>
      </div>
    </div>
  );
}

function ApprovalsPanel({ plan, onUpdated, setBusy, busy, setError }) {
  const [approvals, setApprovals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showRequest, setShowRequest] = useState(false);
  const [opType, setOpType] = useState('withdrawal');
  const [opPayload, setOpPayload] = useState('{\n  "destinationAddress": "0x...",\n  "amountRaw": "1000000"\n}');
  const [requiredApprovals, setRequiredApprovals] = useState(plan.policy?.guardianApprovalsRequiredForWithdrawal || 1);
  const [decisionNote, setDecisionNote] = useState({});

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const r = await ComputeSavingsService.listApprovals(plan._id);
      setApprovals(r.approvals || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [plan._id, setError]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function submitRequest() {
    setBusy(true);
    setError(null);
    try {
      let parsed;
      try {
        parsed = JSON.parse(opPayload);
      } catch {
        throw new Error('operationPayload must be valid JSON');
      }
      await ComputeSavingsService.requestApproval(plan._id, {
        operation: opType,
        operationPayload: parsed,
        requiredApprovals: Number(requiredApprovals) || 1
      });
      setShowRequest(false);
      await refresh();
      onUpdated?.();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function decide(approval, decision) {
    setBusy(true);
    setError(null);
    try {
      await ComputeSavingsService.decideApproval(plan._id, approval._id, decision, decisionNote[approval._id] || undefined);
      await refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function cancel(approval) {
    setBusy(true);
    setError(null);
    try {
      await ComputeSavingsService.cancelApproval(plan._id, approval._id);
      await refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong>Pending and recent approvals</strong>
        <button onClick={() => setShowRequest((v) => !v)} style={primaryButtonStyle}>
          {showRequest ? 'Cancel' : 'Request approval'}
        </button>
      </div>
      {showRequest && (
        <div style={panelStyle}>
          <Field label="Operation">
            <select value={opType} onChange={(e) => setOpType(e.target.value)} style={inputStyle}>
              <option value="withdrawal">withdrawal</option>
              <option value="high_cost_inference">high_cost_inference</option>
              <option value="cu_purchase">cu_purchase</option>
              <option value="plan_close">plan_close</option>
              <option value="admin_adjustment">admin_adjustment</option>
            </select>
          </Field>
          <Field label="Required approvals">
            <input type="number" min={1} max={10} value={requiredApprovals} onChange={(e) => setRequiredApprovals(e.target.value)} style={inputStyle} />
          </Field>
          <Field label="Operation payload (JSON, exact match required when consumed)">
            <textarea value={opPayload} onChange={(e) => setOpPayload(e.target.value)} rows={6} style={{ ...inputStyle, fontFamily: 'monospace', resize: 'vertical' }} />
          </Field>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button onClick={submitRequest} disabled={busy} style={{ ...primaryButtonStyle, opacity: busy ? 0.5 : 1 }}>
              {busy ? 'Requesting…' : 'Submit request'}
            </button>
          </div>
        </div>
      )}
      {loading ? (
        <p style={{ opacity: 0.7 }}>Loading approvals…</p>
      ) : approvals.length === 0 ? (
        <p style={{ opacity: 0.6 }}>No approvals yet.</p>
      ) : (
        approvals.map((a) => (
          <div key={a._id} style={panelStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 600 }}>{a.operation}</div>
                <div style={{ fontSize: 12, opacity: 0.7 }}>
                  Requested {new Date(a.createdAt).toLocaleString()} · {a.decisions?.filter((d) => d.decision === 'approve').length}/{a.requiredApprovals} approvals · expires {new Date(a.expiresAt).toLocaleString()}
                </div>
              </div>
              <ApprovalStatusBadge status={a.status} />
            </div>
            <pre style={{ background: 'var(--color-bg)', padding: 8, borderRadius: 8, fontSize: 12, overflow: 'auto', marginTop: 8 }}>
              {JSON.stringify(a.operationPayload, null, 2)}
            </pre>
            {a.status === 'pending' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <input
                  placeholder="Optional note"
                  value={decisionNote[a._id] || ''}
                  onChange={(e) => setDecisionNote((prev) => ({ ...prev, [a._id]: e.target.value }))}
                  style={inputStyle}
                />
                <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                  <button onClick={() => cancel(a)} disabled={busy} style={ghostButtonStyle}>Cancel request</button>
                  <button onClick={() => decide(a, 'reject')} disabled={busy} style={{ ...ghostButtonStyle, color: '#ff6b6b', borderColor: '#ff6b6b' }}>Reject</button>
                  <button onClick={() => decide(a, 'approve')} disabled={busy} style={primaryButtonStyle}>Approve</button>
                </div>
              </div>
            )}
            {a.status === 'approved' && (
              <div style={{ marginTop: 8, fontSize: 12, color: '#4caf50' }}>
                <CheckCircle2 size={14} /> Ready to consume. Submit the matching operation (e.g. /withdrawals/prepare with `approvalId`) within the expiry window.
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
}

function LifecyclePanel({ plan, onUpdated, setBusy, busy, setError }) {
  const [reason, setReason] = useState('');
  const targets = {
    draft: ['pending_kyc', 'pending_vault', 'closed'],
    pending_kyc: ['active', 'paused', 'closed'],
    pending_vault: ['active', 'paused', 'closed'],
    active: ['paused', 'matured', 'closed'],
    paused: ['active', 'closed'],
    matured: ['closed'],
    closed: []
  };
  const allowed = targets[plan.status] || [];

  async function go(target) {
    setBusy(true);
    setError(null);
    try {
      await ComputeSavingsService.transitionLifecycle(plan._id, target, reason || undefined);
      setReason('');
      onUpdated?.();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <Row label="Current status" value={plan.status} />
      {plan.status === 'closed' && plan.closedReason && <Row label="Closed reason" value={plan.closedReason} />}
      <Field label="Reason (recorded in audit log)">
        <input value={reason} onChange={(e) => setReason(e.target.value)} style={inputStyle} placeholder="e.g. Parent paused contributions" />
      </Field>
      {allowed.length === 0 ? (
        <p style={{ opacity: 0.6 }}>No further lifecycle transitions available.</p>
      ) : (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {allowed.map((t) => (
            <button
              key={t}
              onClick={() => go(t)}
              disabled={busy}
              style={t === 'closed' ? { ...primaryButtonStyle, background: '#ff6b6b' } : primaryButtonStyle}
            >
              {busy ? '…' : `Transition to ${t}`}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
