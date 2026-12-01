import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Link2, CheckSquare, DollarSign, Dumbbell, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export default function GoalIntegrations({ goal, onUpdateGoal, tasks, transactions }) {
  const [showFinancial, setShowFinancial] = useState(goal.category === 'financial');

  const handleFinancialSetup = (targetAmount) => {
    onUpdateGoal({
      ...goal,
      target_amount: parseFloat(targetAmount),
      current_amount: calculateCurrentAmount()
    });
  };

  const calculateCurrentAmount = () => {
    if (!goal.title) return 0;
    // Calculate from savings transactions
    const savingsTransactions = transactions.filter(t => 
      t.category === 'savings' && 
      t.type === 'income' &&
      (t.description?.toLowerCase().includes(goal.title.toLowerCase()) ||
       t.description?.toLowerCase().includes('goal'))
    );
    return savingsTransactions.reduce((sum, t) => sum + (t.amount || 0), 0);
  };

  const linkedTasks = tasks.filter(t => 
    t.description?.toLowerCase().includes(goal.title.toLowerCase()) ||
    t.title?.toLowerCase().includes(goal.title.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-3">
        <Link2 className="w-4 h-4 text-orange-400" />
        <h3 className="text-sm font-semibold text-white">Smart Integrations</h3>
      </div>

      <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3 text-xs text-blue-300">
        <Info className="w-4 h-4 inline mr-1" />
        Automatically track progress from your tasks, finances, and workouts
      </div>

      {/* Financial Goals */}
      {goal.category === 'financial' && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-green-400" />
            <span className="text-sm text-white">Financial Tracking</span>
          </div>
          
          {!goal.target_amount ? (
            <div className="space-y-2">
              <Label className="text-gray-400 text-xs">Set Target Amount</Label>
              <div className="flex gap-2">
                <Input
                  type="number"
                  placeholder="50000"
                  className="bg-white/5 border-white/10 text-white"
                  onBlur={(e) => handleFinancialSetup(e.target.value)}
                />
              </div>
              <p className="text-xs text-gray-500">
                Track savings automatically from your transactions
              </p>
            </div>
          ) : (
            <div className="bg-white/5 border border-white/10 rounded-lg p-3">
              <p className="text-xs text-gray-400">Target: {goal.target_amount.toLocaleString()}</p>
              <p className="text-xs text-gray-400">Current: {(goal.current_amount || 0).toLocaleString()}</p>
              <p className="text-xs text-green-400 mt-1">
                ✓ Automatically tracking from savings transactions
              </p>
            </div>
          )}
        </div>
      )}

      {/* Task Integration */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <CheckSquare className="w-4 h-4 text-orange-400" />
          <span className="text-sm text-white">Linked Tasks</span>
        </div>
        {linkedTasks.length > 0 ? (
          <div className="bg-white/5 border border-white/10 rounded-lg p-3">
            <p className="text-xs text-green-400">
              ✓ {linkedTasks.length} task{linkedTasks.length > 1 ? 's' : ''} linked automatically
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Tasks mentioning "{goal.title}" will update this goal
            </p>
          </div>
        ) : (
          <p className="text-xs text-gray-500">
            Create tasks with this goal's name to auto-link
          </p>
        )}
      </div>

      {/* Workout Integration for Health Goals */}
      {goal.category === 'health' && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Dumbbell className="w-4 h-4 text-blue-400" />
            <span className="text-sm text-white">Fitness Tracking</span>
          </div>
          <p className="text-xs text-gray-500">
            Your workouts automatically contribute to health goals
          </p>
        </div>
      )}
    </div>
  );
}