import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Sparkles,
  Cpu,
  Shield,
  Plus,
  Wallet,
  Activity,
  RefreshCw,
  AlertCircle,
  ChevronRight,
  Info,
  ArrowLeft
} from 'lucide-react';
import { ComputeSavingsService } from '../services/computeSavings';
import { VaultService } from '../services/vault';
import BackToDashboard from '../components/common/BackToDashboard';
import CreatePlanModal from '../components/computeSavings/CreatePlanModal';
import PlanDetail from '../components/computeSavings/PlanDetail';
import { formatUsd, STATUS_COLORS } from '../components/computeSavings/shared';

const PRODUCT_NAME = 'Compute Savings Plan';
const SLOGAN = "A long-term reserve of sovereign AI compute, attached to your child's estate.";
const DISCLAIMERS = [
  'This plan reserves stablecoin value held in an estate-controlled on-chain vault. It is not a deposit account, not insured, not a security, and offers no guaranteed return.',
  'Compute is delivered through Shroud confidential AI inference and is metered in Credit Units. Pricing may change.',
  'You and your guardians control the vault. HEIR never holds the vault private key.'
];

function StatusPill({ status }) {
  const c = STATUS_COLORS[status] || STATUS_COLORS.draft;
  return (
    <span
      style={{
        background: c.bg,
        color: c.fg,
        padding: '0.2rem 0.6rem',
        borderRadius: 999,
        fontSize: 12,
        fontWeight: 600,
        textTransform: 'uppercase',
        letterSpacing: 0.6
      }}
    >
      {status.replace('_', ' ')}
    </span>
  );
}

function PlanCard({ plan, onOpen }) {
  const balanceUsd = plan.financials?.currentVaultBalanceUsd || 0;
  const principalUsd = plan.financials?.principalContributedUsd || 0;
  const computeSpentUsd = plan.financials?.computeSpentUsd || 0;
  const cu = plan.shroud?.cuBalanceCache || 0;
  return (
    <button
      onClick={() => onOpen(plan)}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '0.75rem',
        padding: '1.25rem',
        background: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
        borderRadius: 16,
        textAlign: 'left',
        cursor: 'pointer',
        color: 'var(--color-text)',
        transition: 'border-color 120ms'
      }}
      onMouseOver={(e) => {
        e.currentTarget.style.borderColor = '#cfb53b';
      }}
      onMouseOut={(e) => {
        e.currentTarget.style.borderColor = 'var(--color-border)';
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <Sparkles size={18} color="#cfb53b" />
          <strong style={{ fontSize: 16 }}>{plan.name}</strong>
        </div>
        <StatusPill status={plan.status} />
      </div>
      <div style={{ fontSize: 13, opacity: 0.75 }}>
        For {plan.beneficiary?.name}
        {plan.beneficiary?.relationship ? ` (${plan.beneficiary.relationship})` : ''}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}>
        <Metric label="Vault value" value={formatUsd(balanceUsd)} sub={`${formatUsd(principalUsd)} contributed`} />
        <Metric label="Compute spent" value={formatUsd(computeSpentUsd)} />
        <Metric label="Reserved CU" value={cu.toLocaleString()} />
      </div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginTop: '0.25rem',
          fontSize: 12,
          opacity: 0.7
        }}
      >
        <span>
          {plan.vault?.network || 'no network'} · {plan.vault?.stablecoinSymbol || 'no stablecoin'}
        </span>
        <ChevronRight size={16} />
      </div>
    </button>
  );
}

function Metric({ label, value, sub }) {
  return (
    <div>
      <div style={{ fontSize: 11, opacity: 0.65, textTransform: 'uppercase', letterSpacing: 0.5 }}>
        {label}
      </div>
      <div style={{ fontSize: 18, fontWeight: 600 }}>{value}</div>
      {sub && <div style={{ fontSize: 11, opacity: 0.55 }}>{sub}</div>}
    </div>
  );
}

function EmptyState({ onCreate, hasEstates }) {
  return (
    <div
      style={{
        background: 'var(--color-surface)',
        border: '1px dashed var(--color-border)',
        borderRadius: 16,
        padding: '2.5rem 1.5rem',
        textAlign: 'center'
      }}
    >
      <div
        style={{
          width: 64,
          height: 64,
          borderRadius: '50%',
          background: 'rgba(207,181,59,0.12)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 1rem'
        }}
      >
        <Cpu size={28} color="#cfb53b" />
      </div>
      <h2 style={{ marginBottom: '0.4rem' }}>Reserve sovereign AI compute for your heirs</h2>
      <p style={{ opacity: 0.7, maxWidth: 540, margin: '0 auto 1.5rem' }}>
        Fund an estate-controlled stablecoin vault and earmark it for confidential AI compute through Shroud.
        Cash value stays in your estate. Compute is metered when used.
      </p>
      {hasEstates ? (
        <button
          onClick={onCreate}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            background: 'linear-gradient(135deg, #cfb53b 0%, #a08c2c 100%)',
            color: '#000',
            border: 'none',
            padding: '0.75rem 1.5rem',
            borderRadius: 999,
            fontWeight: 700,
            cursor: 'pointer'
          }}
        >
          <Plus size={16} /> Create your first plan
        </button>
      ) : (
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            color: '#cfb53b',
            fontWeight: 600
          }}
        >
          <AlertCircle size={16} /> Create an estate first to start a plan.
        </div>
      )}
    </div>
  );
}

function DisclosurePanel() {
  return (
    <div
      style={{
        background: 'rgba(207,181,59,0.06)',
        border: '1px solid rgba(207,181,59,0.25)',
        borderRadius: 14,
        padding: '1rem 1.1rem',
        marginTop: '1.5rem',
        fontSize: 13,
        lineHeight: 1.55
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          color: '#cfb53b',
          fontWeight: 700,
          marginBottom: 8
        }}
      >
        <Info size={16} /> About this product
      </div>
      <ul style={{ margin: 0, paddingLeft: '1.1rem' }}>
        {DISCLAIMERS.map((line) => (
          <li key={line} style={{ marginBottom: 6 }}>
            {line}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function ComputeSavings() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [config, setConfig] = useState(null);
  const [user, setUser] = useState(null);
  const [estates, setEstates] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [activePlanId, setActivePlanId] = useState(searchParams.get('plan') || null);

  const loadConfig = useCallback(async () => {
    try {
      const data = await ComputeSavingsService.getConfig();
      setConfig(data);
    } catch (e) {
      console.error('config load failed', e);
    }
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const sessionUser = await VaultService.checkSession();
      if (!sessionUser) {
        navigate('/');
        return;
      }
      VaultService.setUser(sessionUser);
      setUser(sessionUser);

      const [contractsResp, plansResp] = await Promise.all([
        VaultService.getContracts().catch(() => ({ contracts: [], drafts: [] })),
        ComputeSavingsService.listPlans().catch((e) => {
          console.error(e);
          return { plans: [] };
        })
      ]);

      const combined = [
        ...(contractsResp.drafts || []).map((d) => ({
          kind: 'draft',
          vaultId: d.id,
          contractAddress: null,
          network: d.network || null,
          name: d.name || `Draft ${d.id?.slice(0, 6)}`
        })),
        ...(contractsResp.contracts || []).map((c) => ({
          kind: 'deployed',
          vaultId: null,
          contractAddress: c.contractAddress,
          network: c.network,
          name: c.name || `Estate ${c.contractAddress?.slice(0, 8)}`
        }))
      ];
      setEstates(combined);
      setPlans(plansResp.plans || []);
    } catch (e) {
      setError(e.message || 'Failed to load Compute Savings');
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadConfig();
    loadAll();
  }, [loadAll, loadConfig]);

  useEffect(() => {
    const planParam = searchParams.get('plan');
    if (planParam !== activePlanId) {
      setActivePlanId(planParam || null);
    }
  }, [searchParams, activePlanId]);

  const openPlan = useCallback(
    (plan) => {
      setActivePlanId(plan._id);
      const params = new URLSearchParams(searchParams);
      params.set('plan', plan._id);
      setSearchParams(params, { replace: false });
    },
    [searchParams, setSearchParams]
  );

  const closePlan = useCallback(() => {
    setActivePlanId(null);
    const params = new URLSearchParams(searchParams);
    params.delete('plan');
    setSearchParams(params, { replace: false });
  }, [searchParams, setSearchParams]);

  const handleCreated = useCallback(
    async (plan) => {
      setShowCreate(false);
      await loadAll();
      if (plan?._id) openPlan(plan);
    },
    [loadAll, openPlan]
  );

  const totalReserved = useMemo(
    () => plans.reduce((sum, p) => sum + (p.financials?.currentVaultBalanceUsd || 0), 0),
    [plans]
  );
  const totalCu = useMemo(
    () => plans.reduce((sum, p) => sum + (p.shroud?.cuBalanceCache || 0), 0),
    [plans]
  );
  const totalComputeSpent = useMemo(
    () => plans.reduce((sum, p) => sum + (p.financials?.computeSpentUsd || 0), 0),
    [plans]
  );

  if (activePlanId) {
    return (
      <div style={{ padding: '1.5rem', maxWidth: 1100, margin: '0 auto' }}>
        <button
          onClick={closePlan}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            background: 'transparent',
            border: 'none',
            color: 'var(--color-text)',
            cursor: 'pointer',
            marginBottom: '1rem'
          }}
        >
          <ArrowLeft size={16} /> Back to all plans
        </button>
        <PlanDetail planId={activePlanId} config={config} onUpdated={loadAll} />
      </div>
    );
  }

  return (
    <div style={{ padding: '1.5rem', maxWidth: 1100, margin: '0 auto' }}>
      <BackToDashboard />
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1rem',
          marginTop: '1rem'
        }}
      >
        <div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              color: '#cfb53b',
              fontWeight: 700,
              letterSpacing: 1,
              textTransform: 'uppercase',
              fontSize: 12
            }}
          >
            <Sparkles size={14} /> {PRODUCT_NAME}
          </div>
          <h1 style={{ marginTop: 6, marginBottom: 6 }}>For your heirs' future compute</h1>
          <p style={{ opacity: 0.75, maxWidth: 620 }}>{SLOGAN}</p>
        </div>
        {plans.length > 0 && estates.length > 0 && (
          <button
            onClick={() => setShowCreate(true)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              background: 'linear-gradient(135deg, #cfb53b 0%, #a08c2c 100%)',
              color: '#000',
              border: 'none',
              padding: '0.65rem 1.2rem',
              borderRadius: 999,
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            <Plus size={16} /> New plan
          </button>
        )}
      </div>

      {plans.length > 0 && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '1rem',
            marginTop: '1.5rem'
          }}
        >
          <SummaryCard icon={<Wallet size={18} />} label="Plans" value={String(plans.length)} />
          <SummaryCard icon={<Shield size={18} />} label="Vault value" value={formatUsd(totalReserved)} />
          <SummaryCard icon={<Cpu size={18} />} label="Reserved CU" value={totalCu.toLocaleString()} />
          <SummaryCard icon={<Activity size={18} />} label="Compute spent" value={formatUsd(totalComputeSpent)} />
        </div>
      )}

      {error && (
        <div
          style={{
            marginTop: '1.5rem',
            background: 'rgba(255,107,107,0.1)',
            border: '1px solid rgba(255,107,107,0.3)',
            borderRadius: 12,
            padding: '0.85rem 1rem',
            color: '#ff6b6b',
            display: 'flex',
            alignItems: 'center',
            gap: 8
          }}
        >
          <AlertCircle size={16} /> {error}
        </div>
      )}

      <div style={{ marginTop: '1.5rem' }}>
        {loading ? (
          <LoadingPanel />
        ) : plans.length === 0 ? (
          <EmptyState onCreate={() => setShowCreate(true)} hasEstates={estates.length > 0} />
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
              gap: '1rem'
            }}
          >
            {plans.map((p) => (
              <PlanCard key={p._id} plan={p} onOpen={openPlan} />
            ))}
          </div>
        )}
      </div>

      <DisclosurePanel />

      {showCreate && config && (
        <CreatePlanModal
          config={config}
          estates={estates}
          user={user}
          onClose={() => setShowCreate(false)}
          onCreated={handleCreated}
        />
      )}
    </div>
  );
}

function SummaryCard({ icon, label, value }) {
  return (
    <div
      style={{
        background: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
        borderRadius: 14,
        padding: '0.9rem 1rem'
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          color: '#cfb53b',
          marginBottom: 4,
          fontSize: 12,
          textTransform: 'uppercase',
          letterSpacing: 0.6
        }}
      >
        {icon} {label}
      </div>
      <div style={{ fontSize: 22, fontWeight: 700 }}>{value}</div>
    </div>
  );
}

function LoadingPanel() {
  return (
    <div
      style={{
        background: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
        borderRadius: 14,
        padding: '2rem',
        textAlign: 'center'
      }}
    >
      <RefreshCw size={20} color="#cfb53b" style={{ animation: 'spin 1s linear infinite' }} />
      <p style={{ marginTop: 8, opacity: 0.7 }}>Loading your Compute Savings Plans...</p>
      <style>{'@keyframes spin{to{transform:rotate(360deg)}}'}</style>
    </div>
  );
}
