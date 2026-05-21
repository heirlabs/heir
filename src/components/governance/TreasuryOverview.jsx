import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Wallet, TrendingUp, ArrowDownCircle, ArrowUpCircle,
  RefreshCw, PieChart,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart as RechartsPie, Pie, Cell,
} from 'recharts';
import { treasuryManager, BUDGET_CATEGORIES } from '../../services/governance/treasury-manager';

const BUDGET_COLORS = {
  [BUDGET_CATEGORIES.OPERATIONS]: '#3b82f6',
  [BUDGET_CATEGORIES.DEVELOPMENT]: '#8b5cf6',
  [BUDGET_CATEGORIES.LEGAL]: '#f59e0b',
  [BUDGET_CATEGORIES.DISTRIBUTION]: '#10b981',
  [BUDGET_CATEGORIES.EMERGENCY]: '#ef4444',
  [BUDGET_CATEGORIES.GENERAL]: '#6b7280',
};

function formatCurrency(value) {
  if (typeof value !== 'number') {
    const parsed = parseFloat(value);
    if (isNaN(parsed)) return '$0.00';
    value = parsed;
  }
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `$${(value / 1_000).toFixed(2)}K`;
  return `$${value.toFixed(2)}`;
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="bg-gray-900 border border-white/10 rounded-lg p-3 text-sm">
      <p className="text-gray-400 mb-1">{label}</p>
      {payload.map((entry, i) => (
        <p key={i} style={{ color: entry.color }}>
          {entry.name}: {formatCurrency(entry.value)}
        </p>
      ))}
    </div>
  );
}

export default function TreasuryOverview({ daoId }) {
  const [treasury, setTreasury] = useState(null);
  const [spending, setSpending] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  const loadTreasuryData = useCallback(async () => {
    setLoading(true);
    try {
      const [treasuryData, spendingData, txData, budgetData] = await Promise.all([
        treasuryManager.getTotalValue(daoId),
        treasuryManager.getSpending(daoId, 'month'),
        treasuryManager.getTransactionHistory(daoId, { limit: 20 }),
        treasuryManager.getBudgets(daoId),
      ]);
      setTreasury(treasuryData);
      setSpending(spendingData);
      setTransactions(txData.transactions || []);
      setBudgets(budgetData.budgets || []);
    } catch (err) {
      console.error('Failed to load treasury data:', err.message);
    } finally {
      setLoading(false);
    }
  }, [daoId]);

  useEffect(() => { loadTreasuryData(); }, [loadTreasuryData]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <RefreshCw size={24} className="text-[#cfb53b] animate-spin" />
      </div>
    );
  }

  const assets = treasury?.assets || [];
  const totalValue = treasury?.totalValueUSD || 0;
  const monthlySpending = spending?.total || 0;

  const pieData = assets.length > 0
    ? assets.map(a => ({ name: a.symbol || 'Unknown', value: a.valueUSD || 0 }))
    : [{ name: 'Empty', value: 1 }];

  const pieColors = ['#cfb53b', '#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444'];

  const spendingChartData = spending?.breakdown
    ? Object.entries(spending.breakdown).map(([category, amount]) => ({
        category: category.charAt(0).toUpperCase() + category.slice(1),
        amount: typeof amount === 'number' ? amount : parseFloat(amount) || 0,
        fill: BUDGET_COLORS[category] || '#6b7280',
      }))
    : [];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white/5 border border-white/10 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <Wallet size={18} className="text-[#cfb53b]" />
            <span className="text-sm text-gray-400">Total Treasury Value</span>
          </div>
          <p className="text-2xl font-bold text-white">{formatCurrency(totalValue)}</p>
          <p className="text-xs text-gray-500 mt-1">{assets.length} asset{assets.length !== 1 ? 's' : ''}</p>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp size={18} className="text-green-400" />
            <span className="text-sm text-gray-400">Monthly Spending</span>
          </div>
          <p className="text-2xl font-bold text-white">{formatCurrency(monthlySpending)}</p>
          <p className="text-xs text-gray-500 mt-1">Current period</p>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <PieChart size={18} className="text-purple-400" />
            <span className="text-sm text-gray-400">Budget Categories</span>
          </div>
          <p className="text-2xl font-bold text-white">{budgets.length}</p>
          <p className="text-xs text-gray-500 mt-1">Active budgets</p>
        </div>
      </div>

      <div className="flex gap-1 bg-white/5 rounded-lg p-1">
        {['overview', 'spending', 'transactions'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors capitalize ${
              activeTab === tab ? 'bg-[#cfb53b] text-black' : 'text-gray-400 hover:text-white'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white/5 border border-white/10 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-gray-300 mb-4">Asset Breakdown</h3>
            {assets.length > 0 ? (
              <>
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <RechartsPie>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={80}
                        paddingAngle={2}
                        dataKey="value"
                      >
                        {pieData.map((_, i) => (
                          <Cell key={i} fill={pieColors[i % pieColors.length]} />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomTooltip />} />
                    </RechartsPie>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-2 mt-4">
                  {assets.map((asset, i) => (
                    <div key={i} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: pieColors[i % pieColors.length] }}
                        />
                        <span className="text-gray-300">{asset.symbol}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-white">{asset.balance}</span>
                        <span className="text-gray-500 ml-2">({formatCurrency(asset.valueUSD || 0)})</span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="text-center py-8">
                <Wallet size={32} className="text-gray-600 mx-auto mb-2" />
                <p className="text-gray-500 text-sm">No assets in treasury</p>
              </div>
            )}
          </div>

          <div className="bg-white/5 border border-white/10 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-gray-300 mb-4">Budget Utilization</h3>
            {budgets.length > 0 ? (
              <div className="space-y-4">
                {budgets.map((budget, i) => {
                  const utilization = treasuryManager.calculateBudgetUtilization(
                    budget,
                    spending?.breakdown?.[budget.category]
                  );
                  const statusColors = {
                    healthy: 'bg-green-500',
                    warning: 'bg-yellow-500',
                    critical: 'bg-red-500',
                    exceeded: 'bg-red-600',
                    unset: 'bg-gray-500',
                  };
                  return (
                    <div key={i}>
                      <div className="flex items-center justify-between text-sm mb-1">
                        <span className="text-gray-300 capitalize">{budget.category}</span>
                        <span className="text-gray-400">
                          {formatCurrency(utilization.spent)} / {formatCurrency(utilization.limit)}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-white/5 overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.min(utilization.percent, 100)}%` }}
                          className={`h-full rounded-full ${statusColors[utilization.status]}`}
                        />
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {utilization.percent.toFixed(1)}% used — {formatCurrency(utilization.remaining)} remaining
                      </p>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-8">
                <PieChart size={32} className="text-gray-600 mx-auto mb-2" />
                <p className="text-gray-500 text-sm">No budgets configured</p>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'spending' && (
        <div className="bg-white/5 border border-white/10 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-gray-300 mb-4">Spending by Category</h3>
          {spendingChartData.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={spendingChartData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                  <XAxis type="number" tick={{ fill: '#9ca3af', fontSize: 12 }} tickFormatter={formatCurrency} />
                  <YAxis type="category" dataKey="category" tick={{ fill: '#9ca3af', fontSize: 12 }} width={100} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="amount" radius={[0, 4, 4, 0]}>
                    {spendingChartData.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="text-center py-12">
              <TrendingUp size={32} className="text-gray-600 mx-auto mb-2" />
              <p className="text-gray-500 text-sm">No spending data available</p>
            </div>
          )}
        </div>
      )}

      {activeTab === 'transactions' && (
        <div className="bg-white/5 border border-white/10 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-gray-300 mb-4">Recent Transactions</h3>
          {transactions.length > 0 ? (
            <div className="space-y-2">
              {transactions.map((tx, i) => {
                const isDeposit = tx.type === 'deposit';
                return (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.03 }}
                    className="flex items-center justify-between p-3 bg-white/5 rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      {isDeposit ? (
                        <ArrowDownCircle size={18} className="text-green-400" />
                      ) : (
                        <ArrowUpCircle size={18} className="text-red-400" />
                      )}
                      <div>
                        <p className="text-sm text-white capitalize">{tx.type}</p>
                        <p className="text-xs text-gray-400">
                          {tx.from?.slice(0, 6)}...{tx.from?.slice(-4)} →{' '}
                          {tx.to?.slice(0, 6)}...{tx.to?.slice(-4)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`text-sm font-medium ${isDeposit ? 'text-green-400' : 'text-red-400'}`}>
                        {isDeposit ? '+' : '-'}{tx.amount} {tx.symbol || 'ETH'}
                      </p>
                      <p className="text-xs text-gray-500">
                        {tx.timestamp ? new Date(tx.timestamp).toLocaleDateString() : '—'}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12">
              <Wallet size={32} className="text-gray-600 mx-auto mb-2" />
              <p className="text-gray-500 text-sm">No transactions yet</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
