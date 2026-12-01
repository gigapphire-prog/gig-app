import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { PiggyBank, Plus, TrendingUp, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import BudgetCard from './BudgetCard';
import BudgetForm from './BudgetForm';
import EmptyState from '@/components/common/EmptyState';

export default function BudgetOverview({ transactions }) {
  const [showForm, setShowForm] = useState(false);
  const [editingBudget, setEditingBudget] = useState(null);
  const queryClient = useQueryClient();

  const { data: budgets = [], isLoading } = useQuery({
    queryKey: ['budgets'],
    queryFn: () => base44.entities.Budget.list()
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Budget.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
      setShowForm(false);
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Budget.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
      setEditingBudget(null);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Budget.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['budgets'] })
  });

  const handleSave = (data) => {
    if (editingBudget) {
      updateMutation.mutate({ id: editingBudget.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  // Calculate spending per category for current month
  const thisMonth = new Date().getMonth();
  const thisYear = new Date().getFullYear();
  const monthlySpending = transactions
    .filter(t => {
      const tDate = new Date(t.date);
      return t.type === 'expense' && 
             tDate.getMonth() === thisMonth && 
             tDate.getFullYear() === thisYear;
    })
    .reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + (t.amount || 0);
      return acc;
    }, {});

  // Calculate overall budget health
  const activeBudgets = budgets.filter(b => b.active);
  const totalBudgeted = activeBudgets.reduce((sum, b) => sum + b.monthly_limit, 0);
  const totalSpent = activeBudgets.reduce((sum, b) => sum + (monthlySpending[b.category] || 0), 0);
  const overallPercentage = totalBudgeted > 0 ? (totalSpent / totalBudgeted) * 100 : 0;

  const budgetsOverLimit = activeBudgets.filter(b => {
    const spent = monthlySpending[b.category] || 0;
    return (spent / b.monthly_limit) * 100 > 100;
  }).length;

  const budgetsNearLimit = activeBudgets.filter(b => {
    const spent = monthlySpending[b.category] || 0;
    const percentage = (spent / b.monthly_limit) * 100;
    return percentage >= b.alert_threshold && percentage <= 100;
  }).length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="bg-gradient-to-br from-white/[0.05] to-white/[0.02] border border-white/10 rounded-2xl p-6 shadow-lg shadow-orange-500/5"
    >
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <PiggyBank className="w-5 h-5 text-orange-400" />
            Budget Management
          </h2>
          <p className="text-sm text-gray-400 mt-1">Track spending against your monthly budgets</p>
        </div>
        <Button
          onClick={() => setShowForm(true)}
          className="bg-orange-500 hover:bg-orange-600 text-white"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Budget
        </Button>
      </div>

      {/* Overall Summary */}
      {activeBudgets.length > 0 && (
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="bg-white/5 border border-white/10 rounded-xl p-4">
            <p className="text-sm text-gray-400 mb-1">Overall Progress</p>
            <p className={`text-2xl font-bold ${
              overallPercentage > 100 ? 'text-red-400' : 
              overallPercentage >= 80 ? 'text-orange-400' : 
              'text-green-400'
            }`}>
              {overallPercentage.toFixed(0)}%
            </p>
            <p className="text-xs text-gray-500 mt-1">
              {totalSpent.toLocaleString()} / {totalBudgeted.toLocaleString()}
            </p>
          </div>
          
          <div className="bg-white/5 border border-white/10 rounded-xl p-4">
            <p className="text-sm text-gray-400 mb-1">Over Budget</p>
            <div className="flex items-center gap-2">
              <p className="text-2xl font-bold text-red-400">{budgetsOverLimit}</p>
              {budgetsOverLimit > 0 && <AlertTriangle className="w-5 h-5 text-red-400" />}
            </div>
            <p className="text-xs text-gray-500 mt-1">categories</p>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-xl p-4">
            <p className="text-sm text-gray-400 mb-1">Near Limit</p>
            <div className="flex items-center gap-2">
              <p className="text-2xl font-bold text-orange-400">{budgetsNearLimit}</p>
              {budgetsNearLimit > 0 && <TrendingUp className="w-5 h-5 text-orange-400" />}
            </div>
            <p className="text-xs text-gray-500 mt-1">categories</p>
          </div>
        </div>
      )}

      {/* Budget Cards */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-40 bg-white/5 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : budgets.length === 0 ? (
        <EmptyState
          icon={PiggyBank}
          title="No budgets set"
          description="Create budgets to track your spending by category"
          actionLabel="Create Budget"
          onAction={() => setShowForm(true)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {budgets.filter(b => b.active).map((budget) => (
            <BudgetCard
              key={budget.id}
              budget={budget}
              spent={monthlySpending[budget.category] || 0}
              onEdit={(b) => { setEditingBudget(b); setShowForm(true); }}
              onDelete={(id) => deleteMutation.mutate(id)}
            />
          ))}
        </div>
      )}

      {/* Form Modal */}
      <AnimatePresence>
        {showForm && (
          <BudgetForm
            budget={editingBudget}
            onSave={handleSave}
            onClose={() => {
              setShowForm(false);
              setEditingBudget(null);
            }}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
}