import React from 'react';
import { motion } from 'framer-motion';
import { Target, TrendingUp, Clock, Flag } from 'lucide-react';

export default function GoalsSidebar({ goals }) {
  const totalGoals = goals.length;
  const completedGoals = goals.filter(g => g.progress >= 100).length;
  const avgProgress = totalGoals > 0 
    ? Math.round(goals.reduce((acc, g) => acc + (g.progress || 0), 0) / totalGoals)
    : 0;

  const byCategory = goals.reduce((acc, g) => {
    acc[g.category] = (acc[g.category] || 0) + 1;
    return acc;
  }, {});

  const byHorizon = goals.reduce((acc, g) => {
    acc[g.time_horizon] = (acc[g.time_horizon] || 0) + 1;
    return acc;
  }, {});

  const byPriority = {
    high: goals.filter(g => g.priority === 'high').length,
    medium: goals.filter(g => g.priority === 'medium').length,
    low: goals.filter(g => g.priority === 'low').length
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      className="bg-white/[0.03] border border-white/10 rounded-2xl p-5 space-y-6"
    >
      {/* Overview */}
      <div>
        <h3 className="text-sm font-medium text-gray-400 mb-4 flex items-center gap-2">
          <Target className="w-4 h-4 text-orange-500" />
          Overview
        </h3>
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white/5 rounded-xl p-3 text-center">
            <p className="text-2xl font-bold text-white">{totalGoals}</p>
            <p className="text-xs text-gray-500">Total Goals</p>
          </div>
          <div className="bg-white/5 rounded-xl p-3 text-center">
            <p className="text-2xl font-bold text-orange-500">{completedGoals}</p>
            <p className="text-xs text-gray-500">Completed</p>
          </div>
        </div>
        <div className="mt-3 bg-white/5 rounded-xl p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-400">Average Progress</span>
            <span className="text-orange-500 font-medium">{avgProgress}%</span>
          </div>
          <div className="h-2 bg-white/10 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${avgProgress}%` }}
              transition={{ duration: 1 }}
              className="h-full bg-gradient-to-r from-orange-500 to-orange-400 rounded-full"
            />
          </div>
        </div>
      </div>

      {/* By Time Horizon */}
      <div>
        <h3 className="text-sm font-medium text-gray-400 mb-3 flex items-center gap-2">
          <Clock className="w-4 h-4 text-orange-500" />
          By Time Horizon
        </h3>
        <div className="space-y-2">
          {Object.entries(byHorizon).map(([horizon, count]) => (
            <div key={horizon} className="flex items-center justify-between py-1.5">
              <span className="text-sm text-gray-400 capitalize">{horizon}</span>
              <span className="text-sm font-medium text-white bg-white/10 px-2 py-0.5 rounded-md">{count}</span>
            </div>
          ))}
        </div>
      </div>

      {/* By Priority */}
      <div>
        <h3 className="text-sm font-medium text-gray-400 mb-3 flex items-center gap-2">
          <Flag className="w-4 h-4 text-orange-500" />
          By Priority
        </h3>
        <div className="space-y-2">
          <div className="flex items-center justify-between py-1.5">
            <span className="text-sm text-red-400">High</span>
            <span className="text-sm font-medium text-white bg-red-500/20 px-2 py-0.5 rounded-md">{byPriority.high}</span>
          </div>
          <div className="flex items-center justify-between py-1.5">
            <span className="text-sm text-orange-400">Medium</span>
            <span className="text-sm font-medium text-white bg-orange-500/20 px-2 py-0.5 rounded-md">{byPriority.medium}</span>
          </div>
          <div className="flex items-center justify-between py-1.5">
            <span className="text-sm text-gray-400">Low</span>
            <span className="text-sm font-medium text-white bg-gray-500/20 px-2 py-0.5 rounded-md">{byPriority.low}</span>
          </div>
        </div>
      </div>

      {/* By Category */}
      <div>
        <h3 className="text-sm font-medium text-gray-400 mb-3 flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-orange-500" />
          By Category
        </h3>
        <div className="space-y-2">
          {Object.entries(byCategory).map(([cat, count]) => (
            <div key={cat} className="flex items-center justify-between py-1.5">
              <span className="text-sm text-gray-400 capitalize">{cat}</span>
              <span className="text-sm font-medium text-white bg-white/10 px-2 py-0.5 rounded-md">{count}</span>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}