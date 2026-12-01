import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, TrendingUp, Target, Calendar, X, Sparkles } from 'lucide-react';
import { haptics } from '@/components/utils/haptics';

export default function AIVisualAlert({ alerts = [] }) {
  const [visibleAlerts, setVisibleAlerts] = useState([]);
  const [dismissedIds, setDismissedIds] = useState(new Set());

  useEffect(() => {
    // Filter out dismissed alerts
    const newAlerts = alerts.filter(alert => !dismissedIds.has(alert.id));
    setVisibleAlerts(newAlerts);
  }, [alerts, dismissedIds]);

  const handleDismiss = (alertId) => {
    haptics.light();
    setDismissedIds(prev => new Set([...prev, alertId]));
  };

  const getAlertIcon = (type) => {
    switch (type) {
      case 'budget_warning':
        return <AlertTriangle className="w-5 h-5" />;
      case 'goal_reminder':
        return <Target className="w-5 h-5" />;
      case 'deadline':
        return <Calendar className="w-5 h-5" />;
      case 'insight':
        return <Sparkles className="w-5 h-5" />;
      default:
        return <TrendingUp className="w-5 h-5" />;
    }
  };

  const getAlertStyles = (type) => {
    switch (type) {
      case 'budget_warning':
        return 'from-red-500/20 to-red-600/10 border-red-500/40 text-red-400';
      case 'goal_reminder':
        return 'from-blue-500/20 to-blue-600/10 border-blue-500/40 text-blue-400';
      case 'deadline':
        return 'from-orange-500/20 to-orange-600/10 border-orange-500/40 text-orange-400';
      case 'insight':
        return 'from-purple-500/20 to-purple-600/10 border-purple-500/40 text-purple-400';
      default:
        return 'from-orange-500/20 to-orange-600/10 border-orange-500/40 text-orange-400';
    }
  };

  if (visibleAlerts.length === 0) return null;

  return (
    <div className="fixed bottom-6 right-6 z-40 space-y-3 max-w-sm">
      <AnimatePresence>
        {visibleAlerts.map((alert, index) => (
          <motion.div
            key={alert.id}
            initial={{ opacity: 0, x: 100, scale: 0.8 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 100, scale: 0.8 }}
            transition={{ delay: index * 0.1 }}
            className={`bg-gradient-to-br ${getAlertStyles(alert.type)} border rounded-xl p-4 shadow-lg backdrop-blur-md`}
          >
            <div className="flex items-start gap-3">
              <motion.div
                animate={{ rotate: [0, -10, 10, 0] }}
                transition={{ duration: 0.5, repeat: Infinity, repeatDelay: 3 }}
                className={getAlertStyles(alert.type).split(' ').pop()}
              >
                {getAlertIcon(alert.type)}
              </motion.div>

              <div className="flex-1">
                <h4 className="text-white font-semibold text-sm mb-1">
                  {alert.title}
                </h4>
                <p className="text-gray-300 text-xs">
                  {alert.message}
                </p>
                {alert.action && (
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => {
                      haptics.medium();
                      alert.action.onClick();
                      handleDismiss(alert.id);
                    }}
                    className="mt-2 px-3 py-1 bg-white/20 hover:bg-white/30 rounded-lg text-xs font-medium text-white transition-colors"
                  >
                    {alert.action.label}
                  </motion.button>
                )}
              </div>

              <button
                onClick={() => handleDismiss(alert.id)}
                className="p-1 hover:bg-white/10 rounded-lg transition-colors"
              >
                <X className="w-4 h-4 text-gray-400" />
              </button>
            </div>

            {/* Animated progress bar for auto-dismiss */}
            {alert.autoDismiss && (
              <motion.div
                initial={{ width: '100%' }}
                animate={{ width: '0%' }}
                transition={{ duration: alert.autoDismiss / 1000, ease: 'linear' }}
                className="absolute bottom-0 left-0 h-1 bg-white/30 rounded-b-xl"
                onAnimationComplete={() => handleDismiss(alert.id)}
              />
            )}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

// Hook to generate AI alerts based on app data
export function useAIAlerts(transactions, goals, budgets) {
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    const newAlerts = [];

    // Budget warnings
    if (budgets && transactions) {
      budgets.forEach(budget => {
        if (!budget.active) return;
        
        const thisMonth = new Date().getMonth();
        const categoryExpenses = transactions
          .filter(t => t.type === 'expense' && t.category === budget.category)
          .filter(t => new Date(t.date).getMonth() === thisMonth)
          .reduce((sum, t) => sum + t.amount, 0);

        const percentUsed = (categoryExpenses / budget.monthly_limit) * 100;

        if (percentUsed >= budget.alert_threshold && percentUsed < 100) {
          newAlerts.push({
            id: `budget_warning_${budget.category}`,
            type: 'budget_warning',
            title: 'Budget Alert',
            message: `You've used ${percentUsed.toFixed(0)}% of your ${budget.category} budget`,
            autoDismiss: 10000
          });
        } else if (percentUsed >= 100) {
          newAlerts.push({
            id: `budget_exceeded_${budget.category}`,
            type: 'budget_warning',
            title: 'Budget Exceeded',
            message: `You've exceeded your ${budget.category} budget by ${(percentUsed - 100).toFixed(0)}%`,
            autoDismiss: 15000
          });
        }
      });
    }

    // Goal reminders
    if (goals) {
      const today = new Date();
      goals.forEach(goal => {
        if (goal.completed || !goal.deadline) return;

        const deadline = new Date(goal.deadline);
        const daysUntil = Math.ceil((deadline - today) / (1000 * 60 * 60 * 24));

        if (daysUntil <= 7 && daysUntil > 0 && goal.progress < 80) {
          newAlerts.push({
            id: `goal_deadline_${goal.id}`,
            type: 'deadline',
            title: 'Goal Deadline Approaching',
            message: `"${goal.title}" is due in ${daysUntil} days. Current progress: ${goal.progress}%`,
            autoDismiss: 12000
          });
        }
      });

      // Progress insights
      const stagnantGoals = goals.filter(g => 
        !g.completed && 
        g.progress > 0 && 
        g.progress < 50 &&
        g.priority === 'high'
      );

      if (stagnantGoals.length > 0) {
        newAlerts.push({
          id: 'stagnant_goals',
          type: 'insight',
          title: 'Need a Boost?',
          message: `You have ${stagnantGoals.length} high-priority goals that could use attention`,
          autoDismiss: 10000
        });
      }
    }

    setAlerts(newAlerts);
  }, [transactions, goals, budgets]);

  return alerts;
}