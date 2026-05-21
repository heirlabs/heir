import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  FileText, AlertTriangle, Shield, Users, Wallet,
  Settings, ChevronLeft, ChevronRight, Check,
} from 'lucide-react';
import { useAccount } from 'wagmi';
import {
  proposalSystem,
  PROPOSAL_TYPES,
  PROPOSAL_CATEGORIES,
  PROPOSAL_TYPE_CONFIGS,
} from '../../services/governance/proposal-system';

const CATEGORY_OPTIONS = [
  { value: PROPOSAL_CATEGORIES.BENEFICIARY_CHANGE, label: 'Beneficiary Change', icon: Users, description: 'Add, remove, or modify beneficiary allocations' },
  { value: PROPOSAL_CATEGORIES.ASSET_ALLOCATION, label: 'Asset Allocation', icon: Wallet, description: 'Reallocate estate assets between beneficiaries' },
  { value: PROPOSAL_CATEGORIES.EMERGENCY, label: 'Emergency Action', icon: AlertTriangle, description: 'Urgent actions requiring fast resolution' },
  { value: PROPOSAL_CATEGORIES.PARAMETER_CHANGE, label: 'Parameter Change', icon: Settings, description: 'Modify governance parameters (quorum, voting period)' },
  { value: PROPOSAL_CATEGORIES.TREASURY, label: 'Treasury Operation', icon: Wallet, description: 'Deposit, withdraw, or allocate treasury funds' },
  { value: PROPOSAL_CATEGORIES.MEMBERSHIP, label: 'Membership Change', icon: Users, description: 'Add or remove DAO members' },
];

const TYPE_OPTIONS = [
  { value: PROPOSAL_TYPES.STANDARD, label: 'Standard', description: '7-day voting, simple majority, 2-day timelock' },
  { value: PROPOSAL_TYPES.EMERGENCY, label: 'Emergency', description: '24-hour voting, 75% quorum, immediate execution' },
  { value: PROPOSAL_TYPES.CONSTITUTIONAL, label: 'Constitutional', description: '14-day voting, 66% supermajority, 5-day timelock' },
];

const STEPS = ['Type', 'Details', 'Actions', 'Review'];

function formatDuration(seconds) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  if (days > 0) return `${days} day${days > 1 ? 's' : ''}`;
  return `${hours} hour${hours > 1 ? 's' : ''}`;
}

export default function ProposalCreator({ daoId, onCreated, onCancel }) {
  const { address } = useAccount();
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const [formData, setFormData] = useState({
    type: PROPOSAL_TYPES.STANDARD,
    category: PROPOSAL_CATEGORIES.BENEFICIARY_CHANGE,
    title: '',
    description: '',
    actions: [],
  });

  const [actionDraft, setActionDraft] = useState({
    type: 'transfer',
    target: '',
    value: '',
    description: '',
  });

  const updateField = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const addAction = () => {
    if (!actionDraft.description.trim()) return;
    updateField('actions', [...formData.actions, { ...actionDraft, id: Date.now().toString() }]);
    setActionDraft({ type: 'transfer', target: '', value: '', description: '' });
  };

  const removeAction = (id) => {
    updateField('actions', formData.actions.filter(a => a.id !== id));
  };

  const canAdvance = () => {
    switch (step) {
      case 0: return formData.type && formData.category;
      case 1: return formData.title.trim().length >= 5 && formData.description.trim().length >= 20;
      case 2: return true;
      case 3: return true;
      default: return false;
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const result = await proposalSystem.createProposal(daoId, {
        ...formData,
        proposerAddress: address,
      });
      onCreated(result);
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  };

  const typeConfig = PROPOSAL_TYPE_CONFIGS[formData.type];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <button
          onClick={onCancel}
          className="flex items-center gap-1 text-sm text-gray-400 hover:text-white transition-colors"
        >
          <ChevronLeft size={16} />
          Back
        </button>
        <h2 className="text-lg font-bold text-white">Create Proposal</h2>
        <div className="w-16" />
      </div>

      <div className="flex items-center gap-2">
        {STEPS.map((label, i) => (
          <React.Fragment key={label}>
            <div className="flex items-center gap-1.5">
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                i < step ? 'bg-[#cfb53b] text-black'
                  : i === step ? 'bg-[#cfb53b]/20 text-[#cfb53b] border border-[#cfb53b]'
                    : 'bg-white/5 text-gray-500'
              }`}>
                {i < step ? <Check size={12} /> : i + 1}
              </div>
              <span className={`text-xs hidden sm:inline ${i === step ? 'text-white' : 'text-gray-500'}`}>
                {label}
              </span>
            </div>
            {i < STEPS.length - 1 && <div className="flex-1 h-px bg-white/10" />}
          </React.Fragment>
        ))}
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3 text-sm text-red-300">
          <AlertTriangle size={14} className="inline mr-2" />
          {error}
        </div>
      )}

      <motion.div
        key={step}
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -20 }}
        className="space-y-4"
      >
        {step === 0 && (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Category</label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {CATEGORY_OPTIONS.map(opt => {
                  const Icon = opt.icon;
                  return (
                    <button
                      key={opt.value}
                      onClick={() => updateField('category', opt.value)}
                      className={`flex items-start gap-3 p-3 rounded-lg border text-left transition-colors ${
                        formData.category === opt.value
                          ? 'border-[#cfb53b] bg-[#cfb53b]/10'
                          : 'border-white/10 bg-white/5 hover:bg-white/8'
                      }`}
                    >
                      <Icon size={18} className={formData.category === opt.value ? 'text-[#cfb53b]' : 'text-gray-400'} />
                      <div>
                        <p className="text-sm font-medium text-white">{opt.label}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{opt.description}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Proposal Type</label>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                {TYPE_OPTIONS.map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => updateField('type', opt.value)}
                    className={`p-3 rounded-lg border text-left transition-colors ${
                      formData.type === opt.value
                        ? 'border-[#cfb53b] bg-[#cfb53b]/10'
                        : 'border-white/10 bg-white/5 hover:bg-white/8'
                    }`}
                  >
                    <p className="text-sm font-medium text-white">{opt.label}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{opt.description}</p>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Title</label>
              <input
                type="text"
                value={formData.title}
                onChange={e => updateField('title', e.target.value)}
                placeholder="e.g., Add Sarah as beneficiary with 25% allocation"
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-[#cfb53b]"
                maxLength={120}
              />
              <p className="text-xs text-gray-500 mt-1">{formData.title.length}/120 characters</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Description</label>
              <textarea
                value={formData.description}
                onChange={e => updateField('description', e.target.value)}
                placeholder="Describe the proposal in detail: what changes are being proposed, why they're needed, and expected impact..."
                rows={6}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-[#cfb53b] resize-none"
                maxLength={5000}
              />
              <p className="text-xs text-gray-500 mt-1">{formData.description.length}/5000 characters</p>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <p className="text-sm text-gray-400">
              Define the on-chain actions this proposal will execute if approved.
              Actions are optional for informational proposals.
            </p>

            {formData.actions.length > 0 && (
              <div className="space-y-2">
                {formData.actions.map((action, i) => (
                  <div key={action.id} className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                    <div>
                      <p className="text-sm text-white">
                        <span className="text-gray-400 mr-2">#{i + 1}</span>
                        {action.description}
                      </p>
                      {action.target && (
                        <p className="text-xs text-gray-400 mt-0.5 font-mono">
                          Target: {action.target.slice(0, 10)}...
                        </p>
                      )}
                    </div>
                    <button
                      onClick={() => removeAction(action.id)}
                      className="text-red-400 hover:text-red-300 text-xs"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="border border-white/10 rounded-lg p-4 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Action Type</label>
                  <select
                    value={actionDraft.type}
                    onChange={e => setActionDraft(prev => ({ ...prev, type: e.target.value }))}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm"
                  >
                    <option value="transfer">Transfer Funds</option>
                    <option value="add_beneficiary">Add Beneficiary</option>
                    <option value="remove_beneficiary">Remove Beneficiary</option>
                    <option value="update_allocation">Update Allocation</option>
                    <option value="parameter_change">Parameter Change</option>
                    <option value="custom">Custom Action</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Target Address (optional)</label>
                  <input
                    type="text"
                    value={actionDraft.target}
                    onChange={e => setActionDraft(prev => ({ ...prev, target: e.target.value }))}
                    placeholder="0x..."
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm placeholder-gray-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Description</label>
                <input
                  type="text"
                  value={actionDraft.description}
                  onChange={e => setActionDraft(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Describe this action..."
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm placeholder-gray-500"
                />
              </div>
              <button
                onClick={addAction}
                disabled={!actionDraft.description.trim()}
                className="px-4 py-2 bg-white/10 text-white rounded-lg text-sm hover:bg-white/15 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Add Action
              </button>
            </div>
          </>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="bg-white/5 border border-white/10 rounded-xl p-5 space-y-4">
              <div className="flex items-start gap-3">
                <FileText size={20} className="text-[#cfb53b] mt-0.5" />
                <div>
                  <h3 className="text-lg font-semibold text-white">{formData.title}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs px-2 py-0.5 rounded-full bg-[#cfb53b]/20 text-[#cfb53b] capitalize">
                      {formData.type}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-white/10 text-gray-300 capitalize">
                      {formData.category.replace('_', ' ')}
                    </span>
                  </div>
                </div>
              </div>

              <p className="text-sm text-gray-300 whitespace-pre-wrap">{formData.description}</p>

              {formData.actions.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-gray-400 mb-2">ACTIONS ({formData.actions.length})</p>
                  {formData.actions.map((action, i) => (
                    <div key={action.id} className="text-sm text-gray-300 py-1">
                      {i + 1}. {action.description}
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-3 border-t border-white/10">
                <div>
                  <p className="text-xs text-gray-400">Voting Period</p>
                  <p className="text-sm text-white">{formatDuration(typeConfig.votingPeriod)}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Timelock</p>
                  <p className="text-sm text-white">{typeConfig.timelockDelay > 0 ? formatDuration(typeConfig.timelockDelay) : 'Immediate'}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Quorum</p>
                  <p className="text-sm text-white">{typeConfig.quorumPercent}%</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Approval</p>
                  <p className="text-sm text-white">{typeConfig.approvalThreshold}%</p>
                </div>
              </div>

              <p className="text-xs text-gray-500">
                Proposer: {address?.slice(0, 6)}...{address?.slice(-4)}
              </p>
            </div>
          </div>
        )}
      </motion.div>

      <div className="flex items-center justify-between pt-4 border-t border-white/10">
        <button
          onClick={() => step > 0 ? setStep(step - 1) : onCancel()}
          className="px-4 py-2 text-gray-400 hover:text-white transition-colors text-sm"
        >
          {step > 0 ? 'Previous' : 'Cancel'}
        </button>
        {step < STEPS.length - 1 ? (
          <button
            onClick={() => setStep(step + 1)}
            disabled={!canAdvance()}
            className="px-6 py-2 bg-[#cfb53b] text-black rounded-lg font-medium text-sm hover:bg-[#d4be5a] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
            <ChevronRight size={14} className="inline ml-1" />
          </button>
        ) : (
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="px-6 py-2 bg-[#cfb53b] text-black rounded-lg font-medium text-sm hover:bg-[#d4be5a] transition-colors disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : 'Submit Proposal'}
          </button>
        )}
      </div>
    </div>
  );
}
