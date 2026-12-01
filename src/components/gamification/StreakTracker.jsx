import React from 'react';
import { motion } from 'framer-motion';
import { Flame, Calendar } from 'lucide-react';
import { format, differenceInDays, parseISO } from 'date-fns';

export default function StreakTracker({ lastLoginDate, currentStreak = 0 }) {
  const today = new Date();
  const lastLogin = lastLoginDate ? parseISO(lastLoginDate) : null;
  const daysSinceLastLogin = lastLogin ? differenceInDays(today, lastLogin) : null;

  // Calculate if streak is still active
  const isStreakActive = daysSinceLastLogin !== null && daysSinceLastLogin <= 1;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`bg-gradient-to-br ${
        isStreakActive
          ? 'from-orange-500/10 to-red-500/5 border-orange-500/20'
          : 'from-white/5 to-white/0 border-white/10'
      } border rounded-2xl p-5`}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className={`p-2 rounded-lg ${isStreakActive ? 'bg-orange-500/20' : 'bg-white/10'}`}>
            <Flame className={`w-5 h-5 ${isStreakActive ? 'text-orange-400' : 'text-gray-400'}`} />
          </div>
          <div>
            <p className="text-sm text-gray-400">Daily Streak</p>
            <p className="text-xl font-bold text-white">{currentStreak} days</p>
          </div>
        </div>

        {isStreakActive && currentStreak > 0 && (
          <motion.div
            animate={{ scale: [1, 1.2, 1] }}
            transition={{ duration: 1, repeat: Infinity }}
            className="text-2xl"
          >
            🔥
          </motion.div>
        )}
      </div>

      {/* Streak visualization */}
      <div className="flex gap-1 mt-4">
        {[...Array(7)].map((_, i) => {
          const isActive = i < Math.min(currentStreak, 7);
          return (
            <motion.div
              key={i}
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              transition={{ delay: i * 0.05 }}
              className={`flex-1 h-2 rounded-full ${
                isActive ? 'bg-orange-500' : 'bg-white/10'
              }`}
            />
          );
        })}
      </div>

      {currentStreak > 7 && (
        <p className="text-xs text-gray-500 mt-2 text-center">
          Keep it up! 🌟
        </p>
      )}
    </motion.div>
  );
}