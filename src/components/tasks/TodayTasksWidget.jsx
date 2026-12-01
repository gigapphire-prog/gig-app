import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckSquare, CheckCircle, Circle, ArrowRight, Trophy } from 'lucide-react';
import { format } from 'date-fns';
import confetti from 'canvas-confetti';

export default function TodayTasksWidget({ tasks, onToggle, onMoveToNextDay }) {
  const today = format(new Date(), 'yyyy-MM-dd');
  const todayTasks = tasks.filter(t => t.date === today);
  const completedCount = todayTasks.filter(t => t.completed).length;
  const [showCelebration, setShowCelebration] = useState(false);
  const [prevCompletedCount, setPrevCompletedCount] = useState(completedCount);

  // Detect when all tasks are completed
  useEffect(() => {
    const allCompleted = todayTasks.length > 0 && completedCount === todayTasks.length;
    const justCompleted = completedCount > prevCompletedCount && allCompleted;

    if (justCompleted) {
      // Play achievement sound
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const playAchievementSound = () => {
        // Create a triumphant sound sequence
        const times = [0, 0.15, 0.3];
        const frequencies = [523.25, 659.25, 783.99]; // C5, E5, G5 (major chord)
        
        times.forEach((time, i) => {
          const oscillator = audioContext.createOscillator();
          const gainNode = audioContext.createGain();
          
          oscillator.connect(gainNode);
          gainNode.connect(audioContext.destination);
          
          oscillator.frequency.value = frequencies[i];
          oscillator.type = 'triangle';
          
          gainNode.gain.setValueAtTime(0.2, audioContext.currentTime + time);
          gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + time + 0.4);
          
          oscillator.start(audioContext.currentTime + time);
          oscillator.stop(audioContext.currentTime + time + 0.4);
        });
      };

      playAchievementSound();

      // Trigger confetti
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#f97316', '#fb923c', '#fdba74', '#FFD700']
      });

      // Show celebration UI
      setShowCelebration(true);
      setTimeout(() => setShowCelebration(false), 3000);
    }

    setPrevCompletedCount(completedCount);
  }, [completedCount, todayTasks.length, prevCompletedCount]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gradient-to-br from-white/[0.05] to-white/[0.02] border border-white/10 rounded-2xl p-5 hover:border-orange-500/30 transition-all relative overflow-hidden"
    >
      {/* Celebration Overlay */}
      <AnimatePresence>
        {showCelebration && (
          <motion.div
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.5 }}
            className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm z-10 rounded-2xl"
          >
            <motion.div
              initial={{ y: 20 }}
              animate={{ y: 0 }}
              className="text-center"
            >
              <motion.div
                animate={{ 
                  rotate: [0, -10, 10, -10, 10, 0],
                  scale: [1, 1.1, 1.1, 1.1, 1.1, 1]
                }}
                transition={{ duration: 0.6 }}
                className="inline-block"
              >
                <Trophy className="w-16 h-16 text-yellow-400 drop-shadow-[0_0_20px_rgba(250,204,21,0.6)]" />
              </motion.div>
              <motion.h3
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="text-xl font-bold text-white mt-3"
              >
                All Tasks Complete!
              </motion.h3>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="text-sm text-orange-400 mt-1"
              >
                Great job today! 🎉
              </motion.p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-orange-500/20 rounded-lg">
            <CheckSquare className="w-5 h-5 text-orange-400" />
          </div>
          <div>
            <h3 className="text-white font-semibold">Today's Tasks</h3>
            <p className="text-xs text-gray-500">
              {completedCount} of {todayTasks.length} completed
            </p>
          </div>
        </div>
        {todayTasks.length > 0 && (
          <div className="text-right">
            <div className="text-2xl font-bold text-orange-400">
              {Math.round((completedCount / todayTasks.length) * 100)}%
            </div>
          </div>
        )}
      </div>

      {todayTasks.length === 0 ? (
        <p className="text-sm text-gray-500 text-center py-4">No tasks for today</p>
      ) : (
        <div className="space-y-2 max-h-60 overflow-y-auto">
          {todayTasks.map((task) => (
            <motion.div
              key={task.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className={`flex items-center gap-2 p-2 rounded-lg hover:bg-white/5 transition-colors group ${
                task.completed ? 'opacity-60' : ''
              }`}
            >
              <button onClick={() => onToggle(task)} className="flex-shrink-0">
                {task.completed ? (
                  <CheckCircle className="w-4 h-4 text-green-400" />
                ) : (
                  <Circle className="w-4 h-4 text-gray-400 hover:text-orange-400 transition-colors" />
                )}
              </button>
              <p className={`text-sm flex-1 ${task.completed ? 'line-through text-gray-500' : 'text-white'}`}>
                {task.title}
              </p>
              {!task.completed && (
                <button
                  onClick={() => onMoveToNextDay(task)}
                  className="opacity-0 group-hover:opacity-100 transition-opacity"
                  title="Move to next day"
                >
                  <ArrowRight className="w-3.5 h-3.5 text-orange-400 hover:text-orange-300" />
                </button>
              )}
            </motion.div>
          ))}
        </div>
      )}

      {todayTasks.length > 0 && (
        <div className="mt-4 pt-4 border-t border-white/10">
          <div className="flex items-center justify-between text-xs text-gray-500">
            <span>Progress</span>
            <span>{completedCount}/{todayTasks.length}</span>
          </div>
          <div className="mt-2 h-2 bg-white/5 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${(completedCount / todayTasks.length) * 100}%` }}
              className="h-full bg-gradient-to-r from-orange-500 to-orange-600"
            />
          </div>
        </div>
      )}
    </motion.div>
  );
}