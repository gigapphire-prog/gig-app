import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Plus, X, TrendingUp, Loader2, ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { base44 } from '@/api/base44Client';
import { useMutation, useQueryClient } from '@tanstack/react-query';

export default function AIGoalSuggestions({ goals, transactions, trips, workouts, achievements }) {
  const [suggestions, setSuggestions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [expandedIndex, setExpandedIndex] = useState(null);
  const queryClient = useQueryClient();

  const createGoalMutation = useMutation({
    mutationFn: (goalData) => base44.entities.Goal.create(goalData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
    }
  });

  const generateSuggestions = async () => {
    setIsLoading(true);
    try {
      // Analyze user data
      const completedGoals = goals.filter(g => g.completed).length;
      const activeGoals = goals.filter(g => !g.completed);
      const avgProgress = goals.length > 0 
        ? Math.round(goals.reduce((acc, g) => acc + (g.progress || 0), 0) / goals.length)
        : 0;

      const totalIncome = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
      const totalExpenses = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
      const savings = totalIncome - totalExpenses;

      const countriesVisited = [...new Set(trips.map(t => t.country))].length;
      const workoutsThisMonth = workouts.filter(w => {
        const date = new Date(w.date);
        const now = new Date();
        return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
      }).length;

      const goalCategories = goals.map(g => g.category);
      const achievementCount = achievements?.length || 0;

      const prompt = `You are a personal development AI coach. Based on the user's current life data, suggest 3-5 new, meaningful, and achievable goals.

User Data:
- Completed goals: ${completedGoals}
- Active goals: ${activeGoals.length} (categories: ${goalCategories.join(', ')})
- Average goal progress: ${avgProgress}%
- Financial: ${savings} Ft savings
- Travel: ${countriesVisited} countries visited
- Fitness: ${workoutsThisMonth} workouts this month
- Achievements unlocked: ${achievementCount}

Consider:
1. What areas of life are underrepresented in current goals
2. Build on their strengths and achievements
3. Suggest goals that complement their existing goals
4. Mix short-term wins with long-term aspirations

For each goal, provide:
- Title (concise and motivating)
- Description (why this goal matters)
- Category (travel, financial, health, personal, career, other)
- Time horizon (short-term, mid-term, long-term)
- Priority (low, medium, high)
- 3-4 specific, actionable steps to achieve it
- Suggested target amount (if financial goal, in Ft)

Return as JSON array.`;

      const result = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            goals: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  description: { type: "string" },
                  category: { type: "string" },
                  time_horizon: { type: "string" },
                  priority: { type: "string" },
                  target_amount: { type: "number" },
                  steps: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        title: { type: "string" },
                        description: { type: "string" }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      });

      setSuggestions(result.goals || []);
    } catch (error) {
      console.error('Failed to generate suggestions:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddGoal = async (suggestion) => {
    const goalData = {
      title: suggestion.title,
      description: suggestion.description,
      category: suggestion.category,
      time_horizon: suggestion.time_horizon,
      priority: suggestion.priority,
      progress: 0,
      completed: false,
      steps: suggestion.steps.map((step, i) => ({
        id: `step_${Date.now()}_${i}`,
        title: step.title,
        completed: false
      }))
    };

    if (suggestion.target_amount) {
      goalData.target_amount = suggestion.target_amount;
      goalData.current_amount = 0;
    }

    await createGoalMutation.mutateAsync(goalData);
    
    // Remove from suggestions
    setSuggestions(prev => prev.filter(s => s.title !== suggestion.title));
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gradient-to-br from-purple-500/10 to-purple-600/5 border border-purple-500/20 rounded-2xl p-6 mb-6"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-purple-500/20 rounded-xl">
            <Sparkles className="w-5 h-5 text-purple-400" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">AI Goal Suggestions</h3>
            <p className="text-sm text-gray-400">Personalized recommendations based on your journey</p>
          </div>
        </div>

        <Button
          onClick={generateSuggestions}
          disabled={isLoading}
          className="bg-purple-500 hover:bg-purple-600 text-white gap-2"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Analyzing...
            </>
          ) : (
            <>
              <TrendingUp className="w-4 h-4" />
              Get Suggestions
            </>
          )}
        </Button>
      </div>

      <AnimatePresence>
        {suggestions.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-3 mt-6"
          >
            {suggestions.map((suggestion, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-white/5 border border-white/10 rounded-xl p-4 hover:border-purple-500/30 transition-all"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h4 className="text-white font-semibold">{suggestion.title}</h4>
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        suggestion.priority === 'high' 
                          ? 'bg-red-500/20 text-red-400'
                          : suggestion.priority === 'medium'
                          ? 'bg-yellow-500/20 text-yellow-400'
                          : 'bg-blue-500/20 text-blue-400'
                      }`}>
                        {suggestion.priority}
                      </span>
                      <span className="text-xs px-2 py-1 rounded-full bg-purple-500/20 text-purple-400">
                        {suggestion.time_horizon}
                      </span>
                    </div>
                    <p className="text-sm text-gray-400 mb-3">{suggestion.description}</p>

                    {/* Expandable Action Steps */}
                    {suggestion.steps && suggestion.steps.length > 0 && (
                      <div className="mt-3">
                        <button
                          onClick={() => setExpandedIndex(expandedIndex === index ? null : index)}
                          className="flex items-center gap-2 text-sm text-purple-400 hover:text-purple-300 transition-colors"
                        >
                          {expandedIndex === index ? (
                            <>
                              <ChevronUp className="w-4 h-4" />
                              Hide action steps
                            </>
                          ) : (
                            <>
                              <ChevronDown className="w-4 h-4" />
                              Show {suggestion.steps.length} action steps
                            </>
                          )}
                        </button>

                        <AnimatePresence>
                          {expandedIndex === index && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              className="mt-3 space-y-2"
                            >
                              {suggestion.steps.map((step, stepIndex) => (
                                <div key={stepIndex} className="flex items-start gap-2 bg-white/5 rounded-lg p-3">
                                  <div className="flex-shrink-0 w-6 h-6 bg-purple-500/20 rounded-full flex items-center justify-center text-xs text-purple-400 font-semibold mt-0.5">
                                    {stepIndex + 1}
                                  </div>
                                  <div className="flex-1">
                                    <p className="text-sm font-medium text-white">{step.title}</p>
                                    {step.description && (
                                      <p className="text-xs text-gray-400 mt-1">{step.description}</p>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2 ml-4">
                    <Button
                      size="sm"
                      onClick={() => handleAddGoal(suggestion)}
                      className="bg-purple-500 hover:bg-purple-600 text-white gap-1"
                    >
                      <Plus className="w-3 h-3" />
                      Add
                    </Button>
                    <button
                      onClick={() => setSuggestions(prev => prev.filter((_, i) => i !== index))}
                      className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                    >
                      <X className="w-4 h-4 text-gray-400" />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {suggestions.length === 0 && !isLoading && (
        <p className="text-sm text-gray-500 text-center mt-4">
          Click "Get Suggestions" to receive AI-powered goal recommendations
        </p>
      )}
    </motion.div>
  );
}