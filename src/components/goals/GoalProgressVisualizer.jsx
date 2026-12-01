import React from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, Calendar, Target, Zap } from 'lucide-react';
import { differenceInDays, format } from 'date-fns';
import AdvancedChart from '@/components/analytics/AdvancedChart';

export default function GoalProgressVisualizer({ goal, workoutData, transactionData }) {
  const steps = goal.steps || [];
  const completedSteps = steps.filter(s => s.completed).length;
  const daysUntilDeadline = goal.deadline ? differenceInDays(new Date(goal.deadline), new Date()) : null;
  
  // Calculate momentum (work frequency)
  const workDates = goal.work_dates || [];
  const last7Days = workDates.filter(date => {
    const diff = differenceInDays(new Date(), new Date(date));
    return diff <= 7;
  }).length;

  // Prepare chart data for progress over time
  const chartData = workDates.map((date, index) => ({
    date: format(new Date(date), 'MMM d'),
    progress: Math.round((index + 1) / workDates.length * goal.progress)
  }));

  return (
    <div className="space-y-6">
      {/* Progress Overview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-orange-500/10 to-orange-600/5 border border-orange-500/20 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <Target className="w-4 h-4 text-orange-400" />
            <span className="text-xs text-gray-400">Progress</span>
          </div>
          <p className="text-2xl font-bold text-orange-400">{goal.progress}%</p>
        </div>

        <div className="bg-gradient-to-br from-green-500/10 to-green-600/5 border border-green-500/20 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <Zap className="w-4 h-4 text-green-400" />
            <span className="text-xs text-gray-400">Momentum</span>
          </div>
          <p className="text-2xl font-bold text-green-400">{last7Days} days</p>
          <p className="text-xs text-gray-500">worked this week</p>
        </div>

        <div className="bg-gradient-to-br from-blue-500/10 to-blue-600/5 border border-blue-500/20 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="w-4 h-4 text-blue-400" />
            <span className="text-xs text-gray-400">Steps</span>
          </div>
          <p className="text-2xl font-bold text-blue-400">{completedSteps}/{steps.length}</p>
          <p className="text-xs text-gray-500">completed</p>
        </div>

        {daysUntilDeadline !== null && (
          <div className={`bg-gradient-to-br ${
            daysUntilDeadline < 7 ? 'from-red-500/10 to-red-600/5 border-red-500/20' : 'from-purple-500/10 to-purple-600/5 border-purple-500/20'
          } border rounded-xl p-4`}>
            <div className="flex items-center gap-2 mb-2">
              <Calendar className={`w-4 h-4 ${daysUntilDeadline < 7 ? 'text-red-400' : 'text-purple-400'}`} />
              <span className="text-xs text-gray-400">Deadline</span>
            </div>
            <p className={`text-2xl font-bold ${daysUntilDeadline < 7 ? 'text-red-400' : 'text-purple-400'}`}>
              {daysUntilDeadline} days
            </p>
          </div>
        )}
      </div>

      {/* Progress Chart */}
      {chartData.length > 0 && (
        <div className="bg-white/5 border border-white/10 rounded-xl p-5">
          <h4 className="text-sm font-semibold text-white mb-4">Progress Timeline</h4>
          <AdvancedChart
            data={chartData}
            type="area"
            dataKeys={['progress']}
            colors={['#f97316']}
            height={200}
          />
        </div>
      )}

      {/* Financial Progress (if financial goal) */}
      {goal.category === 'financial' && goal.target_amount && (
        <div className="bg-white/5 border border-white/10 rounded-xl p-5">
          <h4 className="text-sm font-semibold text-white mb-4">Savings Progress</h4>
          <div className="space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-gray-400">Current / Target</span>
              <span className="text-white font-semibold">
                {goal.current_amount?.toLocaleString() || 0} / {goal.target_amount.toLocaleString()}
              </span>
            </div>
            <div className="h-3 bg-white/10 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.min((goal.current_amount || 0) / goal.target_amount * 100, 100)}%` }}
                className="h-full bg-gradient-to-r from-green-500 to-green-600"
              />
            </div>
            <div className="flex justify-between text-xs text-gray-500">
              <span>Remaining: {(goal.target_amount - (goal.current_amount || 0)).toLocaleString()}</span>
              <span>{Math.round((goal.current_amount || 0) / goal.target_amount * 100)}% achieved</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}