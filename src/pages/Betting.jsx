import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { motion } from 'framer-motion';
import { Trophy, Plus, DollarSign, Percent, TrendingUp, Target } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import PageHeader from '@/components/common/PageHeader';
import EmptyState from '@/components/common/EmptyState';
import BetForm from '@/components/betting/BetForm';
import BetCard from '@/components/betting/BetCard';
import AIBetScanner from '@/components/betting/AIBetScanner';
import BettingCalendar from '@/components/betting/BettingCalendar';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useCurrencyToHUF } from '@/components/common/useCurrencyConversion';

export default function Betting() {
  const [showForm, setShowForm] = useState(false);
  const [editingBet, setEditingBet] = useState(null);
  const [activeTab, setActiveTab] = useState('all');

  const queryClient = useQueryClient();

  const { data: bets = [], isLoading } = useQuery({
    queryKey: ['bets'],
    queryFn: () => base44.entities.Bet.list('-date')
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Bet.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bets'] });
      setShowForm(false);
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Bet.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bets'] });
      setEditingBet(null);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Bet.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['bets'] })
  });

  const handleSave = (data) => {
    if (editingBet) {
      updateMutation.mutate({ id: editingBet.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  // Calculate stats
  const settledBets = bets.filter(b => b.result === 'win' || b.result === 'loss');
  const totalBets = settledBets.length;
  const winningBets = bets.filter(b => b.result === 'win').length;
  const winRate = totalBets > 0 ? ((winningBets / totalBets) * 100).toFixed(1) : 0;
  
  const totalPL = bets.reduce((sum, b) => sum + (b.profit_loss || 0), 0);
  const totalStaked = bets.reduce((sum, b) => sum + (b.stake || 0), 0);
  const roi = totalStaked > 0 ? ((totalPL / totalStaked) * 100).toFixed(1) : 0;
  
  const avgOdds = totalBets > 0 
    ? (bets.filter(b => b.result === 'win' || b.result === 'loss').reduce((sum, b) => sum + b.odds, 0) / totalBets).toFixed(2)
    : 0;

  // Get currency from first bet or default to USD
  const betCurrency = bets.length > 0 ? bets[0].currency : 'USD';
  const { convertedAmount: totalPLInHUF } = useCurrencyToHUF(totalPL, betCurrency);
  const { convertedAmount: totalStakedInHUF } = useCurrencyToHUF(totalStaked, betCurrency);

  // Sport breakdown
  const sportBreakdown = bets.reduce((acc, bet) => {
    if (!acc[bet.sport]) {
      acc[bet.sport] = { sport: bet.sport, wins: 0, losses: 0, pl: 0 };
    }
    if (bet.result === 'win') acc[bet.sport].wins++;
    if (bet.result === 'loss') acc[bet.sport].losses++;
    acc[bet.sport].pl += bet.profit_loss || 0;
    return acc;
  }, {});

  const sportChartData = Object.values(sportBreakdown);

  // Filter bets
  const filteredBets = bets.filter(b => {
    if (activeTab === 'wins') return b.result === 'win';
    if (activeTab === 'losses') return b.result === 'loss';
    if (activeTab === 'pending') return b.result === 'pending';
    return true;
  });

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <PageHeader
          title="Sports Betting"
          subtitle="Track bets, analyze performance, and manage bankroll"
          icon={Trophy}
        />

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8"
        >
          <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-5">
            <div className="p-2 bg-orange-500/20 rounded-lg w-fit mb-3">
              <Target className="w-5 h-5 text-orange-400" />
            </div>
            <p className="text-sm text-gray-400 mb-1">Total Bets</p>
            <p className="text-2xl font-bold text-white">{bets.length}</p>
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
              {betCurrency !== 'HUF' && totalPLInHUF && (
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
            <p className="text-sm text-gray-400 mb-1">ROI</p>
            <p className={`text-2xl font-bold ${roi >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              {roi}%
            </p>
          </div>

          <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-5">
            <div className="p-2 bg-yellow-500/20 rounded-lg w-fit mb-3">
              <Trophy className="w-5 h-5 text-yellow-400" />
            </div>
            <p className="text-sm text-gray-400 mb-1">Avg Odds</p>
            <p className="text-2xl font-bold text-white">{avgOdds}</p>
          </div>
        </motion.div>

        {/* AI Bet Scanner */}
        <AIBetScanner onBetsExtracted={() => queryClient.invalidateQueries({ queryKey: ['bets'] })} />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Sport Performance */}
            {sportChartData.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-white/[0.03] border border-white/10 rounded-2xl p-6"
              >
                <h2 className="text-lg font-semibold text-white mb-4">Performance by Sport</h2>
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={sportChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                    <XAxis dataKey="sport" stroke="#666" />
                    <YAxis stroke="#666" />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #333', borderRadius: '8px' }}
                      labelStyle={{ color: '#999' }}
                    />
                    <Bar dataKey="pl" fill="#f97316" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </motion.div>
            )}

            {/* Bet List */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-white/[0.03] border border-white/10 rounded-2xl p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-white">Bet History</h2>
                <Button
                  onClick={() => setShowForm(true)}
                  className="bg-orange-500 hover:bg-orange-600 text-white gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Log Bet
                </Button>
              </div>

              <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-4">
                <TabsList className="bg-white/5">
                  <TabsTrigger value="all">All</TabsTrigger>
                  <TabsTrigger value="wins">Wins</TabsTrigger>
                  <TabsTrigger value="losses">Losses</TabsTrigger>
                  <TabsTrigger value="pending">Pending</TabsTrigger>
                </TabsList>
              </Tabs>

              {isLoading ? (
                <div className="space-y-2">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="h-20 bg-white/5 rounded-xl animate-pulse" />
                  ))}
                </div>
              ) : filteredBets.length === 0 ? (
                <EmptyState
                  icon={Trophy}
                  title="No bets yet"
                  description="Start logging your bets to track performance"
                  actionLabel="Log First Bet"
                  onAction={() => setShowForm(true)}
                />
              ) : (
                <div className="space-y-2">
                  {filteredBets.map((bet, index) => (
                    <BetCard
                      key={bet.id}
                      bet={bet}
                      onEdit={setEditingBet}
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
            <BettingCalendar bets={bets} />

            <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6">
              <h3 className="text-sm font-medium text-gray-400 mb-4">Bankroll Management</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-500">Total Staked</span>
                  <span className="text-sm font-medium text-white">
                    {totalStaked.toFixed(2)}
                    {betCurrency !== 'HUF' && totalStakedInHUF && (
                      <span className="text-xs text-gray-500 ml-1">({totalStakedInHUF.toFixed(0)} Ft)</span>
                    )}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-500">Total Return</span>
                  <span className={`text-sm font-medium ${totalPL >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {(totalStaked + totalPL).toFixed(2)}
                  </span>
                </div>
                <div className="h-px bg-white/10" />
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-500">Net P/L</span>
                  <span className={`text-sm font-medium ${totalPL >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {totalPL >= 0 ? '+' : ''}{totalPL.toFixed(2)}
                    {betCurrency !== 'HUF' && totalPLInHUF && (
                      <span className="text-xs text-gray-500 ml-1">({totalPLInHUF.toFixed(0)} Ft)</span>
                    )}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6">
              <h3 className="text-sm font-medium text-gray-400 mb-4">Sport Breakdown</h3>
              <div className="space-y-3">
                {sportChartData.map((sport, idx) => (
                  <div key={idx} className="flex justify-between items-center">
                    <span className="text-sm text-gray-400">{sport.sport}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-green-400">{sport.wins}W</span>
                      <span className="text-xs text-red-400">{sport.losses}L</span>
                      <span className={`text-sm font-medium ${sport.pl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {sport.pl >= 0 ? '+' : ''}{sport.pl.toFixed(1)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>

        {/* Form Modal */}
        {(showForm || editingBet) && (
          <BetForm
            bet={editingBet}
            onSave={handleSave}
            onClose={() => {
              setShowForm(false);
              setEditingBet(null);
            }}
          />
        )}
      </div>
    </div>
  );
}