import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, AlertCircle, Sparkles, Target, Award } from 'lucide-react';
import { startOfMonth, endOfMonth, subMonths, isWithinInterval, format } from 'date-fns';

export default function InsightsEngine({ transactions = [] }) {
  const insights = useMemo(() => {
    const now = new Date();
    const thisMonthStart = startOfMonth(now);
    const thisMonthEnd = endOfMonth(now);
    const lastMonthStart = startOfMonth(subMonths(now, 1));
    const lastMonthEnd = endOfMonth(subMonths(now, 1));

    // Filter transactions by month
    const thisMonthTxns = transactions.filter(t => 
      isWithinInterval(new Date(t.date), { start: thisMonthStart, end: thisMonthEnd })
    );
    const lastMonthTxns = transactions.filter(t => 
      isWithinInterval(new Date(t.date), { start: lastMonthStart, end: lastMonthEnd })
    );

    // Calculate totals
    const thisMonthIncome = thisMonthTxns.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
    const thisMonthExpense = thisMonthTxns.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
    const lastMonthIncome = lastMonthTxns.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
    const lastMonthExpense = lastMonthTxns.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);

    const thisMonthSavings = thisMonthIncome - thisMonthExpense;
    const lastMonthSavings = lastMonthIncome - lastMonthExpense;

    // Category breakdown
    const categoryBreakdown = thisMonthTxns
      .filter(t => t.type === 'expense')
      .reduce((acc, t) => {
        acc[t.category] = (acc[t.category] || 0) + t.amount;
        return acc;
      }, {});

    const topCategories = Object.entries(categoryBreakdown)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 3);

    // Compare to last month
    const lastMonthCategoryBreakdown = lastMonthTxns
      .filter(t => t.type === 'expense')
      .reduce((acc, t) => {
        acc[t.category] = (acc[t.category] || 0) + t.amount;
        return acc;
      }, {});

    const categoryComparisons = Object.entries(categoryBreakdown).map(([category, amount]) => {
      const lastAmount = lastMonthCategoryBreakdown[category] || 0;
      const change = lastAmount > 0 ? ((amount - lastAmount) / lastAmount) * 100 : 0;
      return { category, amount, lastAmount, change };
    }).sort((a, b) => Math.abs(b.change) - Math.abs(a.change));

    // Momentum Score calculation (0-100)
    // Based on: savings rate, income consistency, spending control
    const savingsRate = thisMonthIncome > 0 ? (thisMonthSavings / thisMonthIncome) * 100 : 0;
    const incomeConsistency = lastMonthIncome > 0 ? Math.min(100, (thisMonthIncome / lastMonthIncome) * 100) : 50;
    const spendingControl = lastMonthExpense > 0 ? Math.max(0, 100 - ((thisMonthExpense - lastMonthExpense) / lastMonthExpense) * 100) : 50;
    
    const momentumScore = Math.round((savingsRate * 0.5 + incomeConsistency * 0.3 + spendingControl * 0.2));

    return {
      thisMonthIncome,
      thisMonthExpense,
      thisMonthSavings,
      lastMonthSavings,
      topCategories,
      categoryComparisons,
      momentumScore: Math.min(100, Math.max(0, momentumScore)),
      savingsRate,
      spendingTrend: thisMonthExpense > lastMonthExpense ? 'up' : 'down',
      savingsTrend: thisMonthSavings > lastMonthSavings ? 'up' : 'down'
    };
  }, [transactions]);

  const getMomentumColor = (score) => {
    if (score >= 70) return 'text-green-500';
    if (score >= 40) return 'text-orange-500';
    return 'text-red-500';
  };

  const getMomentumGradient = (score) => {
    if (score >= 70) return 'from-green-500 to-green-400';
    if (score >= 40) return 'from-orange-500 to-orange-400';
    return 'from-red-500 to-red-400';
  };

  return (
    <div className="space-y-4">
      {/* Momentum Score */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-br from-purple-500/10 to-purple-600/5 border border-purple-500/30 rounded-2xl p-6"
      >
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 bg-purple-500/20 rounded-lg">
            <Sparkles className="w-5 h-5 text-purple-500" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">Financial Momentum</h3>
            <p className="text-sm text-gray-400">Your financial health score</p>
          </div>
        </div>

        <div className="flex items-end gap-3 mb-3">
          <motion.span
            key={insights.momentumScore}
            initial={{ scale: 1.2 }}
            animate={{ scale: 1 }}
            className={`text-5xl font-bold ${getMomentumColor(insights.momentumScore)}`}
          >
            {insights.momentumScore}
          </motion.span>
          <span className="text-2xl text-gray-500 mb-1">/ 100</span>
        </div>

        <div className="mb-4">
          <div className="h-3 bg-white/5 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${insights.momentumScore}%` }}
              transition={{ duration: 1, ease: "easeOut" }}
              className={`h-full bg-gradient-to-r ${getMomentumGradient(insights.momentumScore)} rounded-full`}
            />
          </div>
        </div>

        <p className="text-sm text-gray-400">
          {insights.momentumScore >= 70 && "Excellent! You're on track with strong savings and controlled spending."}
          {insights.momentumScore >= 40 && insights.momentumScore < 70 && "Good progress. Consider optimizing your spending in key categories."}
          {insights.momentumScore < 40 && "Focus on increasing income or reducing expenses to improve your momentum."}
        </p>
      </motion.div>

      {/* Top Spending Categories */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-white/[0.03] border border-white/10 rounded-2xl p-6"
      >
        <div className="flex items-center gap-2 mb-4">
          <Target className="w-5 h-5 text-orange-500" />
          <h3 className="text-lg font-semibold text-white">Top Spending Categories</h3>
        </div>
        
        {insights.topCategories.length === 0 ? (
          <p className="text-sm text-gray-500">No expenses recorded this month</p>
        ) : (
          <div className="space-y-3">
            {insights.topCategories.map(([category, amount], idx) => {
              const percentage = (amount / insights.thisMonthExpense) * 100;
              return (
                <div key={category}>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-sm text-gray-300 capitalize">{category}</span>
                    <span className="text-sm font-semibold text-white">
                      {amount.toLocaleString()} ({Math.round(percentage)}%)
                    </span>
                  </div>
                  <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${percentage}%` }}
                      transition={{ duration: 0.8, delay: idx * 0.1 }}
                      className="h-full bg-gradient-to-r from-orange-500 to-orange-400 rounded-full"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </motion.div>

      {/* Month-over-Month Insights */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-white/[0.03] border border-white/10 rounded-2xl p-6"
      >
        <div className="flex items-center gap-2 mb-4">
          <Award className="w-5 h-5 text-blue-500" />
          <h3 className="text-lg font-semibold text-white">Monthly Comparison</h3>
        </div>

        <div className="space-y-4">
          {/* Savings Comparison */}
          <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
            <div>
              <p className="text-sm text-gray-400">Savings This Month</p>
              <p className="text-lg font-semibold text-white">
                {insights.thisMonthSavings.toLocaleString()}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {insights.savingsTrend === 'up' ? (
                <>
                  <TrendingUp className="w-5 h-5 text-green-500" />
                  <span className="text-sm font-medium text-green-500">
                    +{Math.abs(insights.thisMonthSavings - insights.lastMonthSavings).toLocaleString()}
                  </span>
                </>
              ) : (
                <>
                  <TrendingDown className="w-5 h-5 text-red-500" />
                  <span className="text-sm font-medium text-red-500">
                    -{Math.abs(insights.thisMonthSavings - insights.lastMonthSavings).toLocaleString()}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Category Changes */}
          {insights.categoryComparisons.slice(0, 3).map(({ category, change }) => (
            <div key={category} className="flex items-center justify-between">
              <span className="text-sm text-gray-400 capitalize">{category}</span>
              <div className="flex items-center gap-2">
                {change > 0 ? (
                  <>
                    <TrendingUp className="w-4 h-4 text-red-400" />
                    <span className="text-sm text-red-400">+{Math.round(change)}%</span>
                  </>
                ) : change < 0 ? (
                  <>
                    <TrendingDown className="w-4 h-4 text-green-400" />
                    <span className="text-sm text-green-400">{Math.round(change)}%</span>
                  </>
                ) : (
                  <span className="text-sm text-gray-500">No change</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Actionable Insights */}
      {insights.categoryComparisons.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-orange-500/10 border border-orange-500/30 rounded-2xl p-6"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-orange-500 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-white mb-2">Savings Opportunity</h3>
              <p className="text-sm text-gray-300">
                {insights.categoryComparisons[0]?.change > 10 ? (
                  <>Your <span className="text-orange-400 font-medium capitalize">{insights.categoryComparisons[0].category}</span> spending increased by {Math.round(insights.categoryComparisons[0].change)}% this month. Consider reviewing these expenses.</>
                ) : insights.savingsRate < 20 ? (
                  <>Your savings rate is {Math.round(insights.savingsRate)}%. Aim to save at least 20% of your income for better financial health.</>
                ) : (
                  <>Great job! You're maintaining healthy financial habits this month.</>
                )}
              </p>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}