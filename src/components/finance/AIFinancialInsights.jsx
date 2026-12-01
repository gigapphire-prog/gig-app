import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Loader2, TrendingUp, AlertTriangle, Lightbulb, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';

export default function AIFinancialInsights({ transactions }) {
  const [isLoading, setIsLoading] = useState(false);
  const [insights, setInsights] = useState(null);
  const [expanded, setExpanded] = useState(false);

  const generateInsights = async () => {
    setIsLoading(true);
    try {
      const last30Days = transactions.filter(t => {
        const date = new Date(t.date);
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        return date >= thirtyDaysAgo;
      });

      const incomeTotal = last30Days.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
      const expenseTotal = last30Days.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
      
      const categoryBreakdown = last30Days
        .filter(t => t.type === 'expense')
        .reduce((acc, t) => {
          acc[t.category] = (acc[t.category] || 0) + t.amount;
          return acc;
        }, {});

      const response = await base44.integrations.Core.InvokeLLM({
        prompt: `Analyze this 30-day financial data and provide insights:

Income: ${incomeTotal}
Expenses: ${expenseTotal}
Category breakdown: ${JSON.stringify(categoryBreakdown)}

Provide:
1. spending_pattern: Brief analysis of spending patterns (2 sentences)
2. top_concern: Main financial concern or risk (1 sentence)
3. saving_opportunity: Specific actionable saving recommendation (1 sentence)
4. budget_tips: Array of 3 practical budget tips
5. forecast: Prediction for next month based on trends (2 sentences)

Be specific, actionable, and realistic.`,
        response_json_schema: {
          type: "object",
          properties: {
            spending_pattern: { type: "string" },
            top_concern: { type: "string" },
            saving_opportunity: { type: "string" },
            budget_tips: { type: "array", items: { type: "string" } },
            forecast: { type: "string" }
          }
        }
      });

      setInsights(response);
      setExpanded(true);
    } catch (error) {
      toast.error('Failed to generate insights');
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gradient-to-br from-purple-500/10 to-blue-600/5 border border-purple-500/30 rounded-2xl p-6 mb-6"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-purple-500/20 rounded-xl">
            <Sparkles className="w-5 h-5 text-purple-400" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">AI Financial Insights</h3>
            <p className="text-sm text-gray-400">Smart analysis of your spending patterns</p>
          </div>
        </div>
        {!expanded && (
          <Button
            onClick={generateInsights}
            disabled={isLoading || transactions.length === 0}
            className="bg-purple-500 hover:bg-purple-600 text-white gap-2"
            size="sm"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Analyzing...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Analyze
              </>
            )}
          </Button>
        )}
      </div>

      {transactions.length === 0 && (
        <p className="text-sm text-gray-500">Add transactions to get AI-powered insights</p>
      )}

      <AnimatePresence>
        {expanded && insights && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-4 mt-4"
          >
            <div className="flex justify-end mb-2">
              <button
                onClick={() => setExpanded(false)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Spending Pattern */}
            <div className="bg-white/5 border border-white/10 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-4 h-4 text-blue-400" />
                <h4 className="font-semibold text-white text-sm">Spending Pattern</h4>
              </div>
              <p className="text-sm text-gray-300">{insights.spending_pattern}</p>
            </div>

            {/* Top Concern */}
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle className="w-4 h-4 text-red-400" />
                <h4 className="font-semibold text-white text-sm">Watch Out</h4>
              </div>
              <p className="text-sm text-red-300">{insights.top_concern}</p>
            </div>

            {/* Saving Opportunity */}
            <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <Lightbulb className="w-4 h-4 text-green-400" />
                <h4 className="font-semibold text-white text-sm">Saving Opportunity</h4>
              </div>
              <p className="text-sm text-green-300">{insights.saving_opportunity}</p>
            </div>

            {/* Budget Tips */}
            <div className="bg-white/5 border border-white/10 rounded-xl p-4">
              <h4 className="font-semibold text-white text-sm mb-3">Budget Tips</h4>
              <ul className="space-y-2">
                {insights.budget_tips.map((tip, i) => (
                  <li key={i} className="text-sm text-gray-300 flex items-start gap-2">
                    <span className="text-orange-400 mt-0.5">•</span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Forecast */}
            <div className="bg-white/5 border border-white/10 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-4 h-4 text-purple-400" />
                <h4 className="font-semibold text-white text-sm">Next Month Forecast</h4>
              </div>
              <p className="text-sm text-gray-300">{insights.forecast}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}