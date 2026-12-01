import React from 'react';
import { motion } from 'framer-motion';
import { Pencil, Trash2, AlertTriangle, CheckCircle, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function BudgetCard({ budget, spent, onEdit, onDelete }) {
  const percentage = budget.monthly_limit > 0 ? (spent / budget.monthly_limit) * 100 : 0;
  const isOverBudget = percentage > 100;
  const isNearLimit = percentage >= budget.alert_threshold && percentage <= 100;
  const remaining = budget.monthly_limit - spent;

  const getStatusColor = () => {
    if (isOverBudget) return 'red';
    if (isNearLimit) return 'orange';
    return 'green';
  };

  const statusColor = getStatusColor();

  const categoryIcons = {
    food: '🍔',
    transport: '🚗',
    entertainment: '🎮',
    shopping: '🛍️',
    bills: '📄',
    health: '⚕️',
    travel: '✈️',
    education: '📚',
    other: '📦'
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ scale: 1.02 }}
      className={`bg-gradient-to-br from-white/[0.05] to-white/[0.02] border rounded-2xl p-5 hover:shadow-lg transition-all ${
        isOverBudget ? 'border-red-500/30 hover:border-red-500/50' : 
        isNearLimit ? 'border-orange-500/30 hover:border-orange-500/50' : 
        'border-white/10 hover:border-white/20'
      }`}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <span className="text-2xl">{categoryIcons[budget.category]}</span>
          <div>
            <h3 className="text-white font-semibold capitalize">{budget.category}</h3>
            <p className="text-xs text-gray-500">{budget.currency}</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Button
            size="icon"
            variant="ghost"
            onClick={() => onEdit(budget)}
            className="h-8 w-8 hover:bg-white/10"
          >
            <Pencil className="w-3.5 h-3.5 text-gray-400" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            onClick={() => onDelete(budget.id)}
            className="h-8 w-8 hover:bg-red-500/20"
          >
            <Trash2 className="w-3.5 h-3.5 text-red-400" />
          </Button>
        </div>
      </div>

      {/* Status Badge */}
      <div className="mb-4">
        {isOverBudget ? (
          <div className="flex items-center gap-2 text-red-400 text-sm">
            <AlertTriangle className="w-4 h-4" />
            <span>Over budget by {Math.abs(remaining).toLocaleString()} {budget.currency}</span>
          </div>
        ) : isNearLimit ? (
          <div className="flex items-center gap-2 text-orange-400 text-sm">
            <AlertCircle className="w-4 h-4" />
            <span>{remaining.toLocaleString()} {budget.currency} remaining</span>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-green-400 text-sm">
            <CheckCircle className="w-4 h-4" />
            <span>{remaining.toLocaleString()} {budget.currency} remaining</span>
          </div>
        )}
      </div>

      {/* Progress Bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-400">
            {spent.toLocaleString()} / {budget.monthly_limit.toLocaleString()} {budget.currency}
          </span>
          <span className={`font-semibold text-${statusColor}-400`}>
            {Math.min(percentage, 100).toFixed(0)}%
          </span>
        </div>
        <div className="h-2.5 bg-white/5 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(percentage, 100)}%` }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className={`h-full rounded-full ${
              isOverBudget ? 'bg-gradient-to-r from-red-500 to-red-600' :
              isNearLimit ? 'bg-gradient-to-r from-orange-500 to-orange-600' :
              'bg-gradient-to-r from-green-500 to-green-600'
            }`}
          />
        </div>
        {isOverBudget && (
          <div className="h-2.5 bg-red-500/20 rounded-full overflow-hidden -mt-2.5">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(percentage - 100, 100)}%` }}
              transition={{ duration: 0.8, ease: "easeOut", delay: 0.2 }}
              className="h-full bg-red-600 rounded-full"
            />
          </div>
        )}
      </div>
    </motion.div>
  );
}