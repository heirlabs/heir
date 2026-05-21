import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Calculator, TrendingUp, ArrowRight } from 'lucide-react';
import {
  ELYSIUM_CONFIG,
  calculateEstimatedCost,
  getCostBreakdown,
  calculateMonthsToGoal
} from '../../config/elysium';

const CostEstimate = ({ formData, setFormData, onNext, onBack, chain = 'base' }) => {
  const [monthlyDeposit, setMonthlyDeposit] = useState(200);

  const estimatedCost = useMemo(() =>
    calculateEstimatedCost(formData.budgetTier, formData.serviceType),
    [formData.budgetTier, formData.serviceType]
  );

  const breakdown = useMemo(() =>
    getCostBreakdown(formData.budgetTier, formData.serviceType),
    [formData.budgetTier, formData.serviceType]
  );

  const yieldInfo = ELYSIUM_CONFIG.yieldSources[chain] || ELYSIUM_CONFIG.yieldSources.base;

  // Add 10% buffer to recommended goal
  const recommendedGoal = Math.ceil(estimatedCost * 1.1 / 100) * 100;

  const [savingsGoal, setSavingsGoal] = useState(recommendedGoal);

  const monthsToGoal = useMemo(() =>
    calculateMonthsToGoal(0, savingsGoal, monthlyDeposit, yieldInfo.estimatedAPY),
    [savingsGoal, monthlyDeposit, yieldInfo.estimatedAPY]
  );

  const breakdownLabels = {
    service: 'Service & Care',
    vessel: 'Casket / Urn',
    ceremony: 'Ceremony & Venue',
    other: 'Other (flowers, transport, etc.)'
  };

  const handleSetGoal = () => {
    setFormData(prev => ({
      ...prev,
      estimatedCost,
      savingsGoal,
      monthlyDeposit
    }));
    onNext();
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div className="text-center">
        <h2 className="text-3xl font-serif mb-2" style={{ color: 'var(--color-text)' }}>Your Estimated Cost</h2>
        <p className="text-zinc-400">Based on your selections</p>
      </div>

      {/* Cost Breakdown Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl p-6"
        style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
      >
        <div className="flex items-center gap-2 mb-6">
          <Calculator className="text-emerald-400" size={20} />
          <h3 className="text-lg font-medium" style={{ color: 'var(--color-text)' }}>Cost Breakdown</h3>
        </div>

        <div className="space-y-3">
          {Object.entries(breakdown).map(([key, value]) => (
            <div key={key} className="flex justify-between text-zinc-300">
              <span>{breakdownLabels[key] || key}</span>
              <span>${value.toLocaleString()}</span>
            </div>
          ))}
          <div className="pt-3 mt-4 flex justify-between text-xl font-bold" style={{ borderTop: '1px solid var(--color-border)' }}>
            <span style={{ color: 'var(--color-text)' }}>Estimated Total</span>
            <span className="text-emerald-400">${estimatedCost.toLocaleString()}</span>
          </div>
        </div>

        <p className="text-xs text-zinc-500 mt-4">
          * Estimates based on national averages. Actual costs vary by location and provider.
        </p>
      </motion.div>

      {/* Savings Goal Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="rounded-2xl p-6"
        style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
      >
        <div className="flex items-center gap-2 mb-6">
          <TrendingUp className="text-emerald-400" size={20} />
          <h3 className="text-lg font-medium" style={{ color: 'var(--color-text)' }}>Set Your Savings Goal</h3>
        </div>

        <div className="space-y-6">
          {/* Savings Goal Input */}
          <div>
            <label className="block text-sm text-zinc-400 mb-2">
              Savings Goal (we recommend a 10% buffer)
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400">$</span>
              <input
                type="number"
                value={savingsGoal}
                onChange={(e) => setSavingsGoal(Number(e.target.value))}
                className="w-full rounded-xl py-3 pl-8 pr-4 text-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', color: 'var(--color-text)' }}
              />
            </div>
          </div>

          {/* Monthly Deposit Input */}
          <div>
            <label className="block text-sm text-zinc-400 mb-2">
              How much can you save monthly?
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400">$</span>
              <input
                type="number"
                value={monthlyDeposit}
                onChange={(e) => setMonthlyDeposit(Number(e.target.value))}
                className="w-full rounded-xl py-3 pl-8 pr-4 text-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', color: 'var(--color-text)' }}
              />
            </div>
          </div>

          {/* Projection */}
          <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-emerald-300 text-sm">With {yieldInfo.estimatedAPY}% APY from {yieldInfo.protocol}</p>
                <p className="text-lg font-medium mt-1" style={{ color: 'var(--color-text)' }}>
                  {monthsToGoal < 600
                    ? `Fully funded in ${monthsToGoal} months`
                    : 'Increase monthly deposit to reach goal'}
                </p>
              </div>
              <div className="text-right">
                <p className="text-zinc-400 text-xs">Chain</p>
                <p className="text-emerald-400 font-medium capitalize">{chain}</p>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Navigation Buttons */}
      <div className="flex gap-4 pt-4">
        <button
          onClick={onBack}
          className="flex-1 py-4 rounded-xl font-medium text-lg transition-colors" style={{ border: '1px solid var(--color-border)', color: 'var(--color-text-muted)' }}
        >
          Back
        </button>
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleSetGoal}
          className="flex-1 py-4 rounded-xl font-medium text-lg bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center gap-2"
        >
          Set Goal & Continue
          <ArrowRight size={20} />
        </motion.button>
      </div>
    </div>
  );
};

export default CostEstimate;
