import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trophy, X } from 'lucide-react';
import { AchievementSystem } from './AchievementSystem';
import confetti from 'canvas-confetti';

export default function BadgeDisplay({ achievements = [] }) {
  const [showAllBadges, setShowAllBadges] = useState(false);

  const unlockedCount = achievements.length;
  const totalCount = AchievementSystem.achievements.length;

  return (
    <>
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-gradient-to-br from-orange-500/10 to-orange-600/5 border border-orange-500/20 rounded-2xl p-5 cursor-pointer hover:border-orange-500/40 transition-all"
        onClick={() => setShowAllBadges(true)}
      >
        <div className="flex items-center gap-3 mb-3">
          <div className="p-2 bg-orange-500/20 rounded-lg">
            <Trophy className="w-5 h-5 text-orange-400" />
          </div>
          <div>
            <p className="text-sm text-gray-400">Achievements</p>
            <p className="text-xl font-bold text-white">{unlockedCount}/{totalCount}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {achievements.slice(0, 6).map((id) => {
            const achievement = AchievementSystem.getAchievementDetails(id);
            return achievement ? (
              <div
                key={id}
                className="text-2xl"
                title={achievement.name}
              >
                {achievement.icon}
              </div>
            ) : null;
          })}
          {unlockedCount > 6 && (
            <div className="text-sm text-gray-400">+{unlockedCount - 6}</div>
          )}
        </div>
      </motion.div>

      {/* Achievement Modal */}
      <AnimatePresence>
        {showAllBadges && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowAllBadges(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#1a1a1a] border border-orange-500/30 rounded-2xl p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                  <Trophy className="w-6 h-6 text-orange-400" />
                  Achievements
                </h2>
                <button
                  onClick={() => setShowAllBadges(false)}
                  className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5 text-gray-400" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {AchievementSystem.achievements.map((achievement) => {
                  const isUnlocked = achievements.includes(achievement.id);
                  return (
                    <motion.div
                      key={achievement.id}
                      whileHover={isUnlocked ? { scale: 1.02 } : {}}
                      className={`p-4 rounded-xl border transition-all ${
                        isUnlocked
                          ? 'bg-orange-500/10 border-orange-500/30'
                          : 'bg-white/5 border-white/10 opacity-50'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="text-3xl">{achievement.icon}</div>
                        <div className="flex-1">
                          <h3 className="text-white font-semibold mb-1">
                            {achievement.name}
                          </h3>
                          <p className="text-xs text-gray-400">
                            {achievement.description}
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

// Achievement unlock notification component
export function AchievementUnlockNotification({ achievement, onClose }) {
  useEffect(() => {
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 }
    });
  }, []);

  return (
    <motion.div
      initial={{ scale: 0, rotate: -180 }}
      animate={{ scale: 1, rotate: 0 }}
      exit={{ scale: 0, rotate: 180 }}
      className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[100]"
    >
      <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-2xl p-8 shadow-2xl shadow-orange-500/50 border-4 border-yellow-400">
        <div className="text-center">
          <motion.div
            animate={{ rotate: [0, -10, 10, -10, 0] }}
            transition={{ duration: 0.5, repeat: Infinity, repeatDelay: 2 }}
            className="text-6xl mb-4"
          >
            {achievement.icon}
          </motion.div>
          <h3 className="text-2xl font-bold text-white mb-2">Achievement Unlocked!</h3>
          <p className="text-xl font-semibold text-white mb-1">{achievement.name}</p>
          <p className="text-sm text-orange-100">{achievement.description}</p>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onClose}
            className="mt-6 px-6 py-2 bg-white text-orange-600 rounded-lg font-semibold"
          >
            Awesome!
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
}