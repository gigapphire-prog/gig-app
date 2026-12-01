import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { motion } from 'framer-motion';
import { TrendingUp, Plus, DollarSign, Percent, BarChart3, TrendingDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import PageHeader from '@/components/common/PageHeader';
import EmptyState from '@/components/common/EmptyState';
import TradeForm from '@/components/trading/TradeForm';
import TradeCard from '@/components/trading/TradeCard';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useCurrencyToHUF } from '@/components/common/useCurrencyConversion';

export default function Trading() {
  const [showForm, setShowForm] = useState(false);
  const [editingTrade, setEditingTrade] = useState(null);
  const [activeTab, setActiveTab] = useState('all');

  const queryClient = useQueryClient();

  const { data: trades = [], isLoading } = useQuery({
    queryKey: ['trades'],
    queryFn: () => base44.entities.Trade.list('-date')
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Trade.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trades'] });
      setShowForm(false);
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Trade.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trades'] });
      setEditingTrade(null);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Trade.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['trades'] })
  });

  const handleSave = (data) => {
    if (editingTrade) {
      updateMutation.mutate({ id: editingTrade.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  // Calculate stats
  const totalTrades = trades.length;
  const winningTrades = trades.filter(t => t.status === 'win').length;
  const losingTrades = trades.filter(t => t.status === 'loss').length;
  const winRate = totalTrades > 0 ? ((winningTrades / totalTrades) * 100).toFixed(1) : 0;
  
  const totalPL = trades.reduce((sum, t) => sum + (t.profit_loss || 0), 0);
  const avgWin = winningTrades > 0 
    ? trades.filter(t => t.status === 'win').reduce((sum, t) => sum + t.profit_loss, 0) / winningTrades 
    : 0;
  const avgLoss = losingTrades > 0 
    ? trades.filter(t => t.status === 'loss').reduce((sum, t) => sum + t.profit_loss, 0) / losingTrades 
    : 0;
  
  const riskReward = avgLoss !== 0 ? Math.abs(avgWin / avgLoss).toFixed(2) : 0;

  // Get currency from first trade or default to USD
  const tradeCurrency = trades.length > 0 ? trades[0].currency : 'USD';
  const { convertedAmount: totalPLInHUF } = useCurrencyToHUF(totalPL, tradeCurrency);
  const { convertedAmount: avgWinInHUF } = useCurrencyToHUF(avgWin, tradeCurrency);
  const { convertedAmount: avgLossInHUF } = useCurrencyToHUF(avgLoss, tradeCurrency);

  // Equity curve data
  const equityCurveData = trades.slice().reverse().reduce((acc, trade, idx) => {
    const prevEquity = acc.length > 0 ? acc[acc.length - 1].equity : 10000;
    acc.push({
      index: idx + 1,
      equity: prevEquity + (trade.profit_loss || 0),
      trade: trade.instrument
    });
    return acc;
  }, []);

  // Filter trades
  const filteredTrades = trades.filter(t => {
    if (activeTab === 'wins') return t.status === 'win';
    if (activeTab === 'losses') return t.status === 'loss';
    return true;
  });

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <PageHeader
          title="Trading Tracker"
          subtitle="Professional day trading journal and analytics"
          icon={TrendingUp}
        />

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8"
        >
          <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-5">
            <div className="p-2 bg-orange-500/20 rounded-lg w-fit mb-3">
              <BarChart3 className="w-5 h-5 text-orange-400" />
            </div>
            <p className="text-sm text-gray-400 mb-1">Total Trades</p>
            <p className="text-2xl font-bold text-white">{totalTrades}</p>
          </div>

          <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-5">
            <div className="p-2 bg-green-500/20 rounded-lg w-fit mb-3">
              <Percent className="w-5 h-5 text-green-400" />
            </div>
            <p className="text-sm text-gray-400 mb-1">Win Rate</p>
            <p className="text-2xl font-bold text-green-400">{winRate}%</p>
          </div>

          <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-5">
            <div className="p-2 bg-purple-500/20 rounded-lg w-fit mb-3">
              <DollarSign className="w-5 h-5 text-purple-400" />
            </div>
            <p className="text-sm text-gray-400 mb-1">Total P/L</p>
            <p className={`text-2xl font-bold ${totalPL >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              {totalPL >= 0 ? '+' : ''}{totalPL.toFixed(2)}
              {tradeCurrency !== 'HUF' && totalPLInHUF && (
                <span className="text-sm text-gray-400 ml-2">
                  ({totalPLInHUF.toFixed(0)} Ft)
                </span>
              )}
            </p>
          </div>

          <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-5">
            <div className="p-2 bg-blue-500/20 rounded-lg w-fit mb-3">
              <TrendingUp className="w-5 h-5 text-blue-400" />
            </div>
            <p className="text-sm text-gray-400 mb-1">Avg Win</p>
            <p className="text-2xl font-bold text-blue-400">
              +{avgWin.toFixed(2)}
              {tradeCurrency !== 'HUF' && avgWinInHUF && (
                <span className="text-sm text-gray-400 ml-2">
                  ({avgWinInHUF.toFixed(0)} Ft)
                </span>
              )}
            </p>
          </div>

          <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-5">
            <div className="p-2 bg-red-500/20 rounded-lg w-fit mb-3">
              <TrendingDown className="w-5 h-5 text-red-400" />
            </div>
            <p className="text-sm text-gray-400 mb-1">R:R Ratio</p>
            <p className="text-2xl font-bold text-white">{riskReward}</p>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Equity Curve */}
            {equityCurveData.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-white/[0.03] border border-white/10 rounded-2xl p-6"
              >
                <h2 className="text-lg font-semibold text-white mb-4">Equity Curve</h2>
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={equityCurveData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                    <XAxis dataKey="index" stroke="#666" />
                    <YAxis stroke="#666" />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #333', borderRadius: '8px' }}
                      labelStyle={{ color: '#999' }}
                      itemStyle={{ color: '#f97316' }}
                    />
                    <Line type="monotone" dataKey="equity" stroke="#f97316" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </motion.div>
            )}

            {/* Trade List */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-white/[0.03] border border-white/10 rounded-2xl p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-white">Trade History</h2>
                <Button
                  onClick={() => setShowForm(true)}
                  className="bg-orange-500 hover:bg-orange-600 text-white gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Log Trade
                </Button>
              </div>

              <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-4">
                <TabsList className="bg-white/5">
                  <TabsTrigger value="all">All</TabsTrigger>
                  <TabsTrigger value="wins">Wins</TabsTrigger>
                  <TabsTrigger value="losses">Losses</TabsTrigger>
                </TabsList>
              </Tabs>

              {isLoading ? (
                <div className="space-y-2">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="h-20 bg-white/5 rounded-xl animate-pulse" />
                  ))}
                </div>
              ) : filteredTrades.length === 0 ? (
                <EmptyState
                  icon={TrendingUp}
                  title="No trades yet"
                  description="Start logging your trades to build your journal"
                  actionLabel="Log First Trade"
                  onAction={() => setShowForm(true)}
                />
              ) : (
                <div className="space-y-2">
                  {filteredTrades.map((trade, index) => (
                    <TradeCard
                      key={trade.id}
                      trade={trade}
                      onEdit={setEditingTrade}
                      onDelete={(id) => deleteMutation.mutate(id)}
                      delay={index * 0.03}
                    />
                  ))}
                </div>
              )}
            </motion.div>
          </div>

          {/* Sidebar Stats */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="space-y-6"
          >
            <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6">
              <h3 className="text-sm font-medium text-gray-400 mb-4">Performance Breakdown</h3>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="text-sm text-gray-400">Wins</span>
                    <span className="text-sm font-medium text-green-400">{winningTrades}</span>
                  </div>
                  <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(winningTrades / totalTrades) * 100}%` }}
                      transition={{ duration: 0.8 }}
                      className="h-full bg-green-500 rounded-full"
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="text-sm text-gray-400">Losses</span>
                    <span className="text-sm font-medium text-red-400">{losingTrades}</span>
                  </div>
                  <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(losingTrades / totalTrades) * 100}%` }}
                      transition={{ duration: 0.8, delay: 0.2 }}
                      className="h-full bg-red-500 rounded-full"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6">
              <h3 className="text-sm font-medium text-gray-400 mb-4">Trading Metrics</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-500">Avg Win</span>
                  <span className="text-sm font-medium text-green-400">
                    +{avgWin.toFixed(2)}
                    {tradeCurrency !== 'HUF' && avgWinInHUF && (
                      <span className="text-xs text-gray-500 ml-1">({avgWinInHUF.toFixed(0)} Ft)</span>
                    )}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-500">Avg Loss</span>
                  <span className="text-sm font-medium text-red-400">
                    {avgLoss.toFixed(2)}
                    {tradeCurrency !== 'HUF' && avgLossInHUF && (
                      <span className="text-xs text-gray-500 ml-1">({avgLossInHUF.toFixed(0)} Ft)</span>
                    )}
                  </span>
                </div>
                <div className="h-px bg-white/10" />
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-500">Risk/Reward</span>
                  <span className="text-sm font-medium text-white">{riskReward}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-500">Win Rate</span>
                  <span className="text-sm font-medium text-orange-400">{winRate}%</span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Form Modal */}
        {(showForm || editingTrade) && (
          <TradeForm
            trade={editingTrade}
            onSave={handleSave}
            onClose={() => {
              setShowForm(false);
              setEditingTrade(null);
            }}
          />
        )}
      </div>
    </div>
  );
}