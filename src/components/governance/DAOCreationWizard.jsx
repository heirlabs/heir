import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ChevronLeft, ChevronRight, Check, Plus, Trash2,
  Users, Settings, FileText, Shield, AlertTriangle,
} from 'lucide-react';
import { useAccount } from 'wagmi';
import { daoFactory, VOTING_POWER_TYPES, DEFAULT_GOVERNANCE_PARAMS } from '../../services/governance/dao-factory';

const STEPS = ['Basics', 'Members', 'Governance', 'Review'];

const VOTING_POWER_OPTIONS = [
  { value: VOTING_POWER_TYPES.EQUAL, label: 'Equal Voting', description: 'Every member has equal voting power regardless of stake' },
  { value: VOTING_POWER_TYPES.WEIGHTED, label: 'Weighted by Share', description: 'Voting power proportional to inheritance share allocation' },
  { value: VOTING_POWER_TYPES.TIMELOCKED, label: 'Time-Locked', description: 'Voting power increases with membership duration' },
];

function formatDuration(seconds) {
  const days = Math.floor(seconds / 86400);
  return `${days} day${days !== 1 ? 's' : ''}`;
}

export default function DAOCreationWizard({ onCreated, onCancel }) {
  const { address } = useAccount();
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    votingPowerType: VOTING_POWER_TYPES.EQUAL,
    members: [
      { address: address || '', name: '', role: 'admin', votingWeight: 100 },
    ],
    governanceParams: { ...DEFAULT_GOVERNANCE_PARAMS },
  });

  const updateField = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const updateGovernance = (field, value) => {
    setFormData(prev => ({
      ...prev,
      governanceParams: { ...prev.governanceParams, [field]: value },
    }));
  };

  const addMember = () => {
    const newWeight = formData.votingPowerType === VOTING_POWER_TYPES.WEIGHTED
      ? 0
      : 100 / (formData.members.length + 1);

    const updated = formData.members.map(m => ({
      ...m,
      votingWeight: formData.votingPowerType === VOTING_POWER_TYPES.WEIGHTED
        ? m.votingWeight
        : 100 / (formData.members.length + 1),
    }));

    updated.push({
      address: '',
      name: '',
      role: 'member',
      votingWeight: formData.votingPowerType === VOTING_POWER_TYPES.WEIGHTED ? newWeight : 100 / (formData.members.length + 1),
    });

    updateField('members', updated);
  };

  const removeMember = (index) => {
    if (formData.members.length <= 1) return;
    const updated = formData.members.filter((_, i) => i !== index);

    if (formData.votingPowerType === VOTING_POWER_TYPES.EQUAL) {
      const equalWeight = 100 / updated.length;
      updated.forEach(m => { m.votingWeight = equalWeight; });
    }

    updateField('members', updated);
  };

  const updateMember = (index, field, value) => {
    const updated = [...formData.members];
    updated[index] = { ...updated[index], [field]: value };

    if (field === 'votingWeight' && formData.votingPowerType === VOTING_POWER_TYPES.WEIGHTED) {
      updated[index].votingWeight = parseFloat(value) || 0;
    }

    updateField('members', updated);
  };

  const canAdvance = () => {
    switch (step) {
      case 0:
        return formData.name.trim().length >= 2;
      case 1: {
        const validMembers = formData.members.every(
          m => /^0x[a-fA-F0-9]{40}$/.test(m.address)
        );
        const uniqueAddresses = new Set(formData.members.map(m => m.address.toLowerCase()));
        const allUnique = uniqueAddresses.size === formData.members.length;
        if (formData.votingPowerType === VOTING_POWER_TYPES.WEIGHTED) {
          const totalWeight = formData.members.reduce((sum, m) => sum + (m.votingWeight || 0), 0);
          return validMembers && allUnique && Math.abs(totalWeight - 100) < 0.1;
        }
        return validMembers && allUnique && formData.members.length >= 1;
      }
      case 2:
        return true;
      case 3:
        return true;
      default:
        return false;
    }
  };

  const weightTotal = formData.members.reduce((sum, m) => sum + (m.votingWeight || 0), 0);

  const handleSubmit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const result = await daoFactory.createDAO({
        ...formData,
        creatorAddress: address,
      });
      onCreated(result);
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <button
          onClick={onCancel}
          className="flex items-center gap-1 text-sm text-gray-400 hover:text-white transition-colors"
        >
          <ChevronLeft size={16} />
          Cancel
        </button>
        <h2 className="text-lg font-bold text-white">Create Family DAO</h2>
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
        className="space-y-5"
      >
        {step === 0 && (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">DAO Name</label>
              <input
                type="text"
                value={formData.name}
                onChange={e => updateField('name', e.target.value)}
                placeholder="e.g., Johnson Family Estate DAO"
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-[#cfb53b]"
                maxLength={60}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Description (optional)</label>
              <textarea
                value={formData.description}
                onChange={e => updateField('description', e.target.value)}
                placeholder="Describe the purpose of this DAO..."
                rows={3}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-[#cfb53b] resize-none"
                maxLength={500}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Voting Power Model</label>
              <div className="space-y-2">
                {VOTING_POWER_OPTIONS.map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => {
                      updateField('votingPowerType', opt.value);
                      if (opt.value === VOTING_POWER_TYPES.EQUAL) {
                        const equalWeight = 100 / formData.members.length;
                        updateField('members', formData.members.map(m => ({ ...m, votingWeight: equalWeight })));
                      }
                    }}
                    className={`w-full p-3 rounded-lg border text-left transition-colors ${
                      formData.votingPowerType === opt.value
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
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-400">
                Add members who will participate in governance decisions.
              </p>
              <button
                onClick={addMember}
                className="px-3 py-1.5 bg-white/10 text-white rounded-lg text-sm hover:bg-white/15 transition-colors"
              >
                <Plus size={14} className="inline mr-1" />
                Add Member
              </button>
            </div>

            <div className="space-y-3">
              {formData.members.map((member, i) => (
                <div key={i} className="bg-white/5 border border-white/10 rounded-lg p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-400">Member #{i + 1}</span>
                    <div className="flex items-center gap-2">
                      <select
                        value={member.role}
                        onChange={e => updateMember(i, 'role', e.target.value)}
                        className="bg-white/5 border border-white/10 rounded px-2 py-1 text-xs text-white"
                      >
                        <option value="admin">Admin</option>
                        <option value="member">Member</option>
                        <option value="guardian">Guardian</option>
                      </select>
                      {formData.members.length > 1 && (
                        <button
                          onClick={() => removeMember(i)}
                          className="p-1 text-red-400 hover:text-red-300"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-gray-400 mb-1">Wallet Address</label>
                      <input
                        type="text"
                        value={member.address}
                        onChange={e => updateMember(i, 'address', e.target.value)}
                        placeholder="0x..."
                        className={`w-full bg-white/5 border rounded-lg px-3 py-2 text-white text-sm placeholder-gray-500 focus:outline-none ${
                          member.address && !/^0x[a-fA-F0-9]{40}$/.test(member.address)
                            ? 'border-red-500/50'
                            : 'border-white/10 focus:border-[#cfb53b]'
                        }`}
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-400 mb-1">Name (optional)</label>
                      <input
                        type="text"
                        value={member.name}
                        onChange={e => updateMember(i, 'name', e.target.value)}
                        placeholder="Name"
                        className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm placeholder-gray-500 focus:outline-none focus:border-[#cfb53b]"
                      />
                    </div>
                  </div>

                  {formData.votingPowerType === VOTING_POWER_TYPES.WEIGHTED && (
                    <div>
                      <label className="block text-xs text-gray-400 mb-1">
                        Voting Weight (%)
                      </label>
                      <input
                        type="number"
                        value={member.votingWeight}
                        onChange={e => updateMember(i, 'votingWeight', e.target.value)}
                        min="0"
                        max="100"
                        step="0.1"
                        className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-[#cfb53b]"
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>

            {formData.votingPowerType === VOTING_POWER_TYPES.WEIGHTED && (
              <div className={`text-sm p-3 rounded-lg ${
                Math.abs(weightTotal - 100) < 0.1
                  ? 'bg-green-500/10 text-green-300'
                  : 'bg-red-500/10 text-red-300'
              }`}>
                Total weight: {weightTotal.toFixed(1)}%
                {Math.abs(weightTotal - 100) >= 0.1 && ' (must equal 100%)'}
              </div>
            )}
          </>
        )}

        {step === 2 && (
          <>
            <p className="text-sm text-gray-400">
              Configure how proposals are created, voted on, and executed.
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Voting Period
                </label>
                <select
                  value={formData.governanceParams.votingPeriod}
                  onChange={e => updateGovernance('votingPeriod', parseInt(e.target.value, 10))}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white"
                >
                  <option value={86400}>1 day</option>
                  <option value={259200}>3 days</option>
                  <option value={604800}>7 days</option>
                  <option value={1209600}>14 days</option>
                  <option value={2592000}>30 days</option>
                </select>
                <p className="text-xs text-gray-500 mt-1">How long members can vote on proposals</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Voting Delay
                </label>
                <select
                  value={formData.governanceParams.votingDelay}
                  onChange={e => updateGovernance('votingDelay', parseInt(e.target.value, 10))}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white"
                >
                  <option value={0}>No delay</option>
                  <option value={3600}>1 hour</option>
                  <option value={86400}>1 day</option>
                  <option value={172800}>2 days</option>
                </select>
                <p className="text-xs text-gray-500 mt-1">Delay before voting begins after proposal creation</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Quorum ({formData.governanceParams.quorum}%)
                </label>
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={formData.governanceParams.quorum}
                  onChange={e => updateGovernance('quorum', parseInt(e.target.value, 10))}
                  className="w-full accent-[#cfb53b]"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Minimum percentage of voting power required for a valid vote
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Proposal Threshold
                </label>
                <select
                  value={formData.governanceParams.proposalThreshold}
                  onChange={e => updateGovernance('proposalThreshold', parseInt(e.target.value, 10))}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white"
                >
                  <option value={1}>Any member (1% voting power)</option>
                  <option value={5}>5% voting power</option>
                  <option value={10}>10% voting power</option>
                  <option value={25}>25% voting power</option>
                </select>
                <p className="text-xs text-gray-500 mt-1">Minimum voting power needed to create a proposal</p>
              </div>
            </div>
          </>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="bg-white/5 border border-white/10 rounded-xl p-5 space-y-4">
              <div className="flex items-center gap-3">
                <Shield size={24} className="text-[#cfb53b]" />
                <div>
                  <h3 className="text-lg font-bold text-white">{formData.name}</h3>
                  {formData.description && (
                    <p className="text-sm text-gray-400 mt-0.5">{formData.description}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-3 border-t border-white/10">
                <div>
                  <p className="text-xs text-gray-400">Members</p>
                  <p className="text-sm font-medium text-white">{formData.members.length}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Voting Model</p>
                  <p className="text-sm font-medium text-white capitalize">
                    {formData.votingPowerType}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Voting Period</p>
                  <p className="text-sm font-medium text-white">
                    {formatDuration(formData.governanceParams.votingPeriod)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Quorum</p>
                  <p className="text-sm font-medium text-white">{formData.governanceParams.quorum}%</p>
                </div>
              </div>

              <div className="pt-3 border-t border-white/10">
                <p className="text-xs font-semibold text-gray-400 mb-2">MEMBERS</p>
                <div className="space-y-2">
                  {formData.members.map((member, i) => (
                    <div key={i} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[#cfb53b] to-[#8a7a26] flex items-center justify-center text-xs font-bold text-black">
                          {(member.name || member.address.slice(2, 4)).slice(0, 2).toUpperCase()}
                        </div>
                        <span className="text-white">{member.name || 'Member'}</span>
                        <span className="text-xs text-gray-500 font-mono">
                          {member.address.slice(0, 6)}...{member.address.slice(-4)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-400 capitalize">{member.role}</span>
                        <span className="text-xs text-[#cfb53b]">{member.votingWeight?.toFixed(1)}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-3 text-sm text-yellow-300">
              <AlertTriangle size={14} className="inline mr-2" />
              Creating a DAO is a governance action. Once created, changes require proposals approved by members.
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
            {submitting ? 'Creating DAO...' : 'Create DAO'}
          </button>
        )}
      </div>
    </div>
  );
}
