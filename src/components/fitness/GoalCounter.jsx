import React from 'react';
import { motion } from 'framer-motion';
import { Target, TrendingUp } from 'lucide-react';

export default function GoalCounter({ targetDays, completedDays, weekRange }) {
  const percentage = Math.round((completedDays / targetDays) * 100);
  const isOnTrack = completedDays >= targetDays;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gradient-to-br from-orange-500/10 to-orange-600/5 border border-orange-500/30 rounded-2xl p-6"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-orange-500/20 rounded-lg">
            <Target className="w-5 h-5 text-orange-500" />
          </div>
          <div>
            <h3 className="text-sm font-medium text-gray-400">Weekly Goal</h3>
            {weekRange && (
              <p className="text-xs text-gray-500">{weekRange}</p>
            )}
          </div>
        </div>
        {isOnTrack && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="p-2 bg-green-500/20 rounded-lg"
          >
            <TrendingUp className="w-4 h-4 text-green-500" />
          </motion.div>
        )}
      </div>

      <div className="flex items-end gap-2 mb-3">
        <motion.span
          key={completedDays}
          initial={{ scale: 1.2 }}
          animate={{ scale: 1 }}
          className="text-5xl font-bold text-orange-500"
        >
          {completedDays}
        </motion.span>
        <span className="text-2xl text-gray-500 mb-1">/ {targetDays}</span>
        <span className="text-sm text-gray-400 mb-2">days</span>
      </div>

      <div className="mb-3">
        <div className="h-3 bg-white/5 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(percentage, 100)}%` }}
            transition={{ duration: 1, ease: "easeOut" }}
            className={`h-full rounded-full ${
              isOnTrack 
                ? 'bg-gradient-to-r from-green-500 to-green-400' 
                : 'bg-gradient-to-r from-orange-500 to-orange-400'
            }`}
          />
        </div>
      </div>

      <div className="flex items-center justify-between text-sm">
        <span className={isOnTrack ? 'text-green-400' : 'text-gray-400'}>
          {percentage}% complete
        </span>
        {!isOnTrack && targetDays - completedDays > 0 && (
          <span className="text-gray-500">
            {targetDays - completedDays} days to go
          </span>
        )}
        {isOnTrack && (
          <span className="text-green-400 font-medium">
            Goal achieved! 🎉
          </span>
        )}
      </div>
    </motion.div>
  );
}