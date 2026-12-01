import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { motion, AnimatePresence } from 'framer-motion';
import { Wallet, Plus, TrendingUp, TrendingDown, PiggyBank, ArrowUpRight, ArrowDownRight, Trash2, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import PageHeader from '@/components/common/PageHeader';
import EmptyState from '@/components/common/EmptyState';
import TransactionForm from '@/components/finance/TransactionForm';
import TransactionList from '@/components/finance/TransactionList';
import FinanceChart from '@/components/finance/FinanceChart';
import InsightsEngine from '@/components/finance/InsightsEngine';
import AIFinancialInsights from '@/components/finance/AIFinancialInsights';
import RecurringTransactions from '@/components/finance/RecurringTransactions';
import AdvancedReports from '@/components/finance/AdvancedReports';
import AdvancedChart from '@/components/analytics/AdvancedChart';
import BudgetOverview from '@/components/finance/BudgetOverview';
import { GoalProgressAutomation } from '@/components/goals/GoalProgressAutomation';

export default function Finance() {
  const [showForm, setShowForm] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [activeTab, setActiveTab] = useState('all');
  const [formType, setFormType] = useState('expense');
  const [showClearAllDialog, setShowClearAllDialog] = useState(false);

  const queryClient = useQueryClient();

  const { data: transactions = [], isLoading } = useQuery({
    queryKey: ['transactions'],
    queryFn: () => base44.entities.Transaction.list('-date')
  });

  const { data: goals = [] } = useQuery({
    queryKey: ['goals'],
    queryFn: () => base44.entities.Goal.list()
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Transaction.create(data),
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      // Auto-update financial goals
      const allTransactions = await base44.entities.Transaction.list();
      await GoalProgressAutomation.syncAllFinancialGoals(goals, allTransactions);
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      setShowForm(false);
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Transaction.update(id, data),
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      // Auto-update financial goals
      const allTransactions = await base44.entities.Transaction.list();
      await GoalProgressAutomation.syncAllFinancialGoals(goals, allTransactions);
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      setEditingTransaction(null);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Transaction.delete(id),
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      // Auto-update financial goals
      const allTransactions = await base44.entities.Transaction.list();
      await GoalProgressAutomation.syncAllFinancialGoals(goals, allTransactions);
      queryClient.invalidateQueries({ queryKey: ['goals'] });
    }
  });

  const clearAllMutation = useMutation({
    mutationFn: async () => {
      const deletePromises = transactions.map(t => base44.entities.Transaction.delete(t.id));
      await Promise.all(deletePromises);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      setShowClearAllDialog(false);
    }
  });

  const handleSave = (data) => {
    if (editingTransaction) {
      updateMutation.mutate({ id: editingTransaction.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const totalIncome = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + (t.amount || 0), 0);
  const totalExpenses = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + (t.amount || 0), 0);
  const balance = totalIncome - totalExpenses;
  const savingsRate = totalIncome > 0 ? Math.round(((totalIncome - totalExpenses) / totalIncome) * 100) : 0;

  const filteredTransactions = activeTab === 'all' 
    ? transactions 
    : transactions.filter(t => t.type === activeTab);

  // Category breakdown for expenses
  const expensesByCategory = transactions
    .filter(t => t.type === 'expense')
    .reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + (t.amount || 0);
      return acc;
    }, {});

  const topCategories = Object.entries(expensesByCategory)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 5);

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <PageHeader
          title="Financial Tracking"
          subtitle="Monitor your income, expenses, and savings"
          icon={Wallet}
        />

        {/* Stats Cards */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8"
        >
          <motion.div 
            whileHover={{ scale: 1.02, y: -2 }}
            className="bg-gradient-to-br from-green-500/10 to-green-600/5 border border-green-500/20 rounded-2xl p-5 hover:border-green-500/40 transition-all cursor-pointer"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-green-500/20 rounded-lg">
                <ArrowUpRight className="w-5 h-5 text-green-400" />
              </div>
              <span className="text-xs text-gray-500">Total</span>
            </div>
            <p className="text-sm text-gray-400 mb-1">Income</p>
            <p className="text-2xl font-bold text-green-400">+{(totalIncome/1000).toFixed(0)}k Ft</p>
          </motion.div>

          <motion.div 
            whileHover={{ scale: 1.02, y: -2 }}
            className="bg-gradient-to-br from-red-500/10 to-red-600/5 border border-red-500/20 rounded-2xl p-5 hover:border-red-500/40 transition-all cursor-pointer"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-red-500/20 rounded-lg">
                <ArrowDownRight className="w-5 h-5 text-red-400" />
              </div>
              <span className="text-xs text-gray-500">Total</span>
            </div>
            <p className="text-sm text-gray-400 mb-1">Expenses</p>
            <p className="text-2xl font-bold text-red-400">-{(totalExpenses/1000).toFixed(0)}k Ft</p>
          </motion.div>

          <motion.div 
            whileHover={{ scale: 1.02, y: -2 }}
            className="bg-gradient-to-br from-orange-500/10 to-orange-600/5 border border-orange-500/20 rounded-2xl p-5 hover:border-orange-500/40 transition-all cursor-pointer"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-orange-500/20 rounded-lg">
                <Wallet className="w-5 h-5 text-orange-400" />
              </div>
            </div>
            <p className="text-sm text-gray-400 mb-1">Balance</p>
            <p className={`text-2xl font-bold ${balance >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              {balance >= 0 ? '+' : ''}{(balance/1000).toFixed(0)}k Ft
            </p>
          </motion.div>

          <motion.div 
            whileHover={{ scale: 1.02, y: -2 }}
            className="bg-gradient-to-br from-purple-500/10 to-purple-600/5 border border-purple-500/20 rounded-2xl p-5 hover:border-purple-500/40 transition-all cursor-pointer"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-purple-500/20 rounded-lg">
                <PiggyBank className="w-5 h-5 text-purple-400" />
              </div>
            </div>
            <p className="text-sm text-gray-400 mb-1">Savings Rate</p>
            <p className="text-2xl font-bold text-purple-400">{savingsRate}%</p>
          </motion.div>
        </motion.div>

        {/* Budget Overview */}
        <BudgetOverview transactions={transactions} />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
          {/* Chart & Transactions */}
          <div className="lg:col-span-2 space-y-6">
            {/* Chart */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-gradient-to-br from-white/[0.05] to-white/[0.02] border border-white/10 rounded-2xl p-6 shadow-lg shadow-orange-500/5"
            >
              <h2 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-orange-400" />
                Monthly Overview
              </h2>
              <FinanceChart transactions={transactions} />
            </motion.div>

            {/* Transactions List */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-gradient-to-br from-white/[0.05] to-white/[0.02] border border-white/10 rounded-2xl p-6 shadow-lg shadow-orange-500/5"
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                  <Wallet className="w-5 h-5 text-orange-400" />
                  Transactions
                </h2>
                <div className="flex gap-2">
                  {transactions.length > 0 && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setShowClearAllDialog(true)}
                      className="border-red-500/30 text-red-400 hover:bg-red-500/10"
                    >
                      <Trash2 className="w-4 h-4 mr-1" />
                      Clear All
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => { setFormType('income'); setShowForm(true); }}
                    className="border-green-500/30 text-green-400 hover:bg-green-500/10"
                  >
                    <TrendingUp className="w-4 h-4 mr-1" />
                    Income
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => { setFormType('expense'); setShowForm(true); }}
                    className="bg-orange-500 hover:bg-orange-600"
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Expense
                  </Button>
                </div>
              </div>

              <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-4">
                <TabsList className="bg-white/5">
                  <TabsTrigger value="all">All</TabsTrigger>
                  <TabsTrigger value="income">Income</TabsTrigger>
                  <TabsTrigger value="expense">Expenses</TabsTrigger>
                </TabsList>
              </Tabs>

              {isLoading ? (
                <div className="space-y-2">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="h-16 bg-white/5 rounded-xl animate-pulse" />
                  ))}
                </div>
              ) : filteredTransactions.length === 0 ? (
                <EmptyState
                  icon={Wallet}
                  title="No transactions yet"
                  description="Start tracking your finances"
                  action={() => setShowForm(true)}
                  actionLabel="Add Transaction"
                />
              ) : (
                <TransactionList
                  transactions={filteredTransactions}
                  onEdit={setEditingTransaction}
                  onDelete={(id) => deleteMutation.mutate(id)}
                />
              )}
            </motion.div>
          </div>

          {/* Sidebar - Insights & Tools */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="space-y-6"
          >
            <AIFinancialInsights transactions={transactions} />
            <RecurringTransactions />
            <AdvancedReports transactions={transactions} />
            <InsightsEngine transactions={transactions} />
          </motion.div>
        </div>

        {/* Form Modal */}
        {(showForm || editingTransaction) && (
          <TransactionForm
            transaction={editingTransaction}
            defaultType={formType}
            onSave={handleSave}
            onClose={() => {
              setShowForm(false);
              setEditingTransaction(null);
            }}
          />
        )}

        {/* Clear All Confirmation Dialog */}
        <AlertDialog open={showClearAllDialog} onOpenChange={setShowClearAllDialog}>
          <AlertDialogContent className="bg-[#1a1a1a] border border-red-500/30">
            <AlertDialogHeader>
              <AlertDialogTitle className="text-white flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-red-400" />
                Clear All Transactions?
              </AlertDialogTitle>
              <AlertDialogDescription className="text-gray-400">
                This will permanently delete all {transactions.length} transaction{transactions.length !== 1 ? 's' : ''} from your financial records. This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="bg-white/5 border-white/10 text-white hover:bg-white/10">
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={() => clearAllMutation.mutate()}
                disabled={clearAllMutation.isPending}
                className="bg-red-500 hover:bg-red-600 text-white"
              >
                {clearAllMutation.isPending ? 'Deleting...' : 'Delete All'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}