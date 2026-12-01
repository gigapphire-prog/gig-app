import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, TrendingUp, AlertTriangle, CheckCircle, Lightbulb, X } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { differenceInDays, parseISO } from 'date-fns';

export default function ProactiveInsights({ goals, transactions, trades, bets, workouts }) {
  const [insights, setInsights] = useState([]);
  const [dismissedIds, setDismissedIds] = useState(new Set());

  useEffect(() => {
    generateInsights();
  }, [goals, transactions, trades, bets, workouts]);

  const generateInsights = () => {
    const newInsights = [];

    // Goal insights
    if (goals && goals.length > 0) {
      const overdueGoals = goals.filter(g => {
        if (!g.deadline || g.completed) return false;
        const daysUntil = differenceInDays(parseISO(g.deadline), new Date());
        return daysUntil < 0;
      });

      if (overdueGoals.length > 0) {
        newInsights.push({
          id: 'overdue-goals',
          type: 'warning',
          icon: AlertTriangle,
          title: 'Overdue Goals',
          message: `You have ${overdueGoals.length} goal${overdueGoals.length > 1 ? 's' : ''} past their deadline. Consider reviewing or adjusting them.`,
          color: 'text-red-400',
          bgColor: 'bg-red-500/10',
          borderColor: 'border-red-500/30'
        });
      }

      const highPriorityLowProgress = goals.filter(g => 
        g.priority === 'high' && !g.completed && g.progress < 50
      );

      if (highPriorityLowProgress.length > 0) {
        newInsights.push({
          id: 'high-priority-low-progress',
          type: 'tip',
          icon: Lightbulb,
          title: 'Focus Needed',
          message: `${highPriorityLowProgress.length} high-priority goal${highPriorityLowProgress.length > 1 ? 's are' : ' is'} below 50% completion. Time to prioritize!`,
          color: 'text-yellow-400',
          bgColor: 'bg-yellow-500/10',
          borderColor: 'border-yellow-500/30'
        });
      }

      const almostComplete = goals.filter(g => !g.completed && g.progress >= 80 && g.progress < 100);
      if (almostComplete.length > 0) {
        newInsights.push({
          id: 'almost-complete',
          type: 'success',
          icon: CheckCircle,
          title: 'Almost There!',
          message: `${almostComplete.length} goal${almostComplete.length > 1 ? 's are' : ' is'} over 80% complete. You're so close!`,
          color: 'text-green-400',
          bgColor: 'bg-green-500/10',
          borderColor: 'border-green-500/30'
        });
      }
    }

    // Financial insights
    if (transactions && transactions.length > 0) {
      const thisMonth = new Date().getMonth();
      const monthTransactions = transactions.filter(t => {
        const tDate = new Date(t.date);
        return tDate.getMonth() === thisMonth;
      });

      const expenses = monthTransactions.filter(t => t.type === 'expense');
      const income = monthTransactions.filter(t => t.type === 'income');
      
      const totalExpenses = expenses.reduce((sum, t) => sum + t.amount, 0);
      const totalIncome = income.reduce((sum, t) => sum + t.amount, 0);

      if (totalExpenses > totalIncome * 0.9) {
        newInsights.push({
          id: 'high-expenses',
          type: 'warning',
          icon: AlertTriangle,
          title: 'High Spending Alert',
          message: `Your expenses this month are ${((totalExpenses/totalIncome) * 100).toFixed(0)}% of your income. Consider reviewing your budget.`,
          color: 'text-orange-400',
          bgColor: 'bg-orange-500/10',
          borderColor: 'border-orange-500/30'
        });
      }
    }

    // Trading insights
    if (trades && trades.length >= 5) {
      const recentTrades = trades.slice(0, 5);
      const losses = recentTrades.filter(t => t.status === 'loss').length;
      
      if (losses >= 3) {
        newInsights.push({
          id: 'trading-losses',
          type: 'warning',
          icon: AlertTriangle,
          title: 'Trading Caution',
          message: `You've had ${losses} losses in your last 5 trades. Consider taking a break or reviewing your strategy.`,
          color: 'text-red-400',
          bgColor: 'bg-red-500/10',
          borderColor: 'border-red-500/30'
        });
      }
    }

    // Workout insights
    if (workouts && workouts.length > 0) {
      const lastWeek = workouts.filter(w => {
        const workoutDate = new Date(w.date);
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        return workoutDate >= weekAgo;
      });

      if (lastWeek.length === 0) {
        newInsights.push({
          id: 'no-workouts',
          type: 'tip',
          icon: Lightbulb,
          title: 'Fitness Reminder',
          message: "You haven't logged a workout this week. Even a short session counts!",
          color: 'text-blue-400',
          bgColor: 'bg-blue-500/10',
          borderColor: 'border-blue-500/30'
        });
      } else if (lastWeek.length >= 5) {
        newInsights.push({
          id: 'great-fitness',
          type: 'success',
          icon: TrendingUp,
          title: 'Fitness Streak!',
          message: `Amazing! You've worked out ${lastWeek.length} times this week. Keep it up!`,
          color: 'text-green-400',
          bgColor: 'bg-green-500/10',
          borderColor: 'border-green-500/30'
        });
      }
    }

    setInsights(newInsights.filter(i => !dismissedIds.has(i.id)));
  };

  const dismissInsight = (id) => {
    setDismissedIds(prev => new Set([...prev, id]));
    setInsights(prev => prev.filter(i => i.id !== id));
  };

  if (insights.length === 0) return null;

  return (
    <div className="space-y-3 mb-6">
      <div className="flex items-center gap-2 mb-3">
        <Sparkles className="w-5 h-5 text-orange-400" />
        <h3 className="text-lg font-semibold text-white">AI Insights</h3>
      </div>
      <AnimatePresence>
        {insights.map((insight, index) => {
          const Icon = insight.icon;
          return (
            <motion.div
              key={insight.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ delay: index * 0.1 }}
              className={`p-4 rounded-xl border ${insight.bgColor} ${insight.borderColor} relative group`}
            >
              <button
                onClick={() => dismissInsight(insight.id)}
                className="absolute top-2 right-2 p-1 hover:bg-white/10 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <X className="w-4 h-4 text-gray-400" />
              </button>
              <div className="flex items-start gap-3">
                <div className={`p-2 rounded-lg ${insight.bgColor} ${insight.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <h4 className={`font-semibold ${insight.color} mb-1`}>{insight.title}</h4>
                  <p className="text-sm text-gray-400">{insight.message}</p>
                </div>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}