import React from 'react';
import { motion } from 'framer-motion';
import { Flame, Trees, Leaf, Church, Heart, PartyPopper } from 'lucide-react';
import { ELYSIUM_CONFIG } from '../../config/elysium';

const FuneralForm = ({ formData, setFormData, onNext }) => {
  const { serviceTypes, ceremonyStyles, pricing } = ELYSIUM_CONFIG;

  const serviceIcons = {
    cremation: Flame,
    burial: Trees,
    green: Leaf
  };

  const ceremonyIcons = {
    religious: Church,
    secular: Heart,
    celebration: PartyPopper
  };

  const handleServiceSelect = (type) => {
    setFormData(prev => ({ ...prev, serviceType: type }));
  };

  const handleCeremonySelect = (style) => {
    setFormData(prev => ({ ...prev, ceremonyStyle: style }));
  };

  const handleBudgetSelect = (tier) => {
    setFormData(prev => ({ ...prev, budgetTier: tier }));
  };

  const isComplete = formData.serviceType && formData.ceremonyStyle && formData.budgetTier;

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div className="text-center">
        <h2 className="text-3xl font-serif mb-2" style={{ color: 'var(--color-text)' }}>Plan Your Farewell</h2>
        <p className="text-zinc-400">Answer a few questions to get your personalized cost estimate</p>
      </div>

      {/* Service Type Selection */}
      <div className="space-y-4">
        <label className="block text-sm font-medium text-zinc-300">
          What type of service do you prefer?
        </label>
        <div className="grid grid-cols-3 gap-4">
          {Object.entries(serviceTypes).map(([key, value]) => {
            const Icon = serviceIcons[key];
            const isSelected = formData.serviceType === key;
            return (
              <motion.button
                key={key}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleServiceSelect(key)}
                className={`p-4 rounded-xl border-2 transition-all text-left ${
                  isSelected
                    ? 'border-emerald-500 bg-emerald-500/10'
                    : ''
                }`}
                style={!isSelected ? { background: 'var(--color-surface)', borderColor: 'var(--color-border)' } : undefined}
              >
                <Icon
                  size={24}
                  className={isSelected ? 'text-emerald-400' : 'text-zinc-400'}
                />
                <h3 className={`mt-2 font-medium ${isSelected ? 'text-emerald-400' : ''}`} style={!isSelected ? { color: 'var(--color-text)' } : undefined}>
                  {value.name}
                </h3>
                <p className="text-xs text-zinc-500 mt-1">{value.description}</p>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Ceremony Style Selection */}
      <div className="space-y-4">
        <label className="block text-sm font-medium text-zinc-300">
          What style of ceremony?
        </label>
        <div className="grid grid-cols-3 gap-4">
          {Object.entries(ceremonyStyles).map(([key, value]) => {
            const Icon = ceremonyIcons[key];
            const isSelected = formData.ceremonyStyle === key;
            return (
              <motion.button
                key={key}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleCeremonySelect(key)}
                className={`p-4 rounded-xl border-2 transition-all text-left ${
                  isSelected
                    ? 'border-emerald-500 bg-emerald-500/10'
                    : ''
                }`}
                style={!isSelected ? { background: 'var(--color-surface)', borderColor: 'var(--color-border)' } : undefined}
              >
                <Icon
                  size={24}
                  className={isSelected ? 'text-emerald-400' : 'text-zinc-400'}
                />
                <h3 className={`mt-2 font-medium ${isSelected ? 'text-emerald-400' : ''}`} style={!isSelected ? { color: 'var(--color-text)' } : undefined}>
                  {value.name}
                </h3>
                <p className="text-xs text-zinc-500 mt-1">{value.description}</p>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Budget Tier Selection */}
      <div className="space-y-4">
        <label className="block text-sm font-medium text-zinc-300">
          What's your budget range?
        </label>
        <div className="grid grid-cols-3 gap-4">
          {Object.entries(pricing).map(([key, value]) => {
            const isSelected = formData.budgetTier === key;
            return (
              <motion.button
                key={key}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleBudgetSelect(key)}
                className={`p-4 rounded-xl border-2 transition-all text-left ${
                  isSelected
                    ? 'border-emerald-500 bg-emerald-500/10'
                    : ''
                }`}
                style={!isSelected ? { background: 'var(--color-surface)', borderColor: 'var(--color-border)' } : undefined}
              >
                <div className={`text-lg font-bold ${isSelected ? 'text-emerald-400' : ''}`} style={!isSelected ? { color: 'var(--color-text)' } : undefined}>
                  {value.name}
                </div>
                <div className={`text-sm ${isSelected ? 'text-emerald-300' : 'text-zinc-400'}`}>
                  {value.range}
                </div>
                <p className="text-xs text-zinc-500 mt-2">{value.description}</p>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Continue Button */}
      <div className="pt-4">
        <motion.button
          whileHover={{ scale: isComplete ? 1.02 : 1 }}
          whileTap={{ scale: isComplete ? 0.98 : 1 }}
          onClick={onNext}
          disabled={!isComplete}
          className={`w-full py-4 rounded-xl font-medium text-lg transition-all ${
            isComplete
              ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
              : 'cursor-not-allowed'
          }`}
          style={!isComplete ? { background: 'var(--color-surface)', color: 'var(--color-text-muted)' } : undefined}
        >
          Get Cost Estimate
        </motion.button>
      </div>
    </div>
  );
};

export default FuneralForm;
