import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Pencil, Trash2, Calendar, Flag, Clock, Sparkles, TrendingUp, CheckCircle2, ChevronDown, Target } from 'lucide-react';
import { format } from 'date-fns';
import confetti from 'canvas-confetti';
import GoalCalendar from './GoalCalendar';
import GoalStepsManager from './GoalStepsManager';
import GoalProgressVisualizer from './GoalProgressVisualizer';
import MotivationalPrompts from './MotivationalPrompts';
import GoalIntegrations from './GoalIntegrations';
import { base44 } from '@/api/base44Client';
import { useQueryClient, useQuery } from '@tanstack/react-query';

const categoryColors = {
  travel: 'bg-blue-500/20 text-blue-400',
  financial: 'bg-green-500/20 text-green-400',
  health: 'bg-red-500/20 text-red-400',
  personal: 'bg-purple-500/20 text-purple-400',
  career: 'bg-yellow-500/20 text-yellow-400',
  other: 'bg-gray-500/20 text-gray-400'
};

const priorityColors = {
  low: 'text-gray-400',
  medium: 'text-orange-400',
  high: 'text-red-400'
};

const horizonIcons = {
  'short-term': '⚡',
  'mid-term': '📅',
  'long-term': '🎯'
};

export default function GoalCard({ goal, onEdit, onDelete, delay = 0 }) {
  const isCompleted = goal.progress >= 100;
  const [showCalendar, setShowCalendar] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [previousProgress, setPreviousProgress] = useState(goal.progress);
  const queryClient = useQueryClient();

  const { data: tasks = [] } = useQuery({
    queryKey: ['tasks'],
    queryFn: () => base44.entities.Task.list()
  });

  const { data: transactions = [] } = useQuery({
    queryKey: ['transactions'],
    queryFn: () => base44.entities.Transaction.list()
  });

  useEffect(() => {
    if (goal.progress >= 100 && previousProgress < 100) {
      // Goal just completed! Trigger celebration
      const duration = 3000;
      const animationEnd = Date.now() + duration;
      const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

      function randomInRange(min, max) {
        return Math.random() * (max - min) + min;
      }

      const interval = setInterval(function() {
        const timeLeft = animationEnd - Date.now();

        if (timeLeft <= 0) {
          return clearInterval(interval);
        }

        const particleCount = 50 * (timeLeft / duration);
        
        confetti({
          ...defaults,
          particleCount,
          origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 },
          colors: ['#fb923c', '#f97316', '#ea580c', '#fdba74', '#ffedd5']
        });
        confetti({
          ...defaults,
          particleCount,
          origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 },
          colors: ['#fb923c', '#f97316', '#ea580c', '#fdba74', '#ffedd5']
        });
      }, 250);
    }
    setPreviousProgress(goal.progress);
  }, [goal.progress, previousProgress]);

  const handleUpdateGoal = async (updatedGoal) => {
    await base44.entities.Goal.update(goal.id, updatedGoal);
    queryClient.invalidateQueries({ queryKey: ['goals'] });
  };

  const handleMotivationDismiss = (date) => {
    handleUpdateGoal({ ...goal, last_motivation_date: date });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      className={`relative bg-white/[0.03] border border-white/10 rounded-2xl p-5 hover:border-orange-500/30 transition-all duration-300 group ${isCompleted ? 'ring-2 ring-orange-500/30' : ''}`}
    >
      {isCompleted && (
        <motion.div
          initial={{ scale: 0, rotate: -180 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 200, damping: 10 }}
          className="absolute -top-2 -right-2 p-2 bg-gradient-to-br from-orange-400 to-orange-600 rounded-full shadow-lg shadow-orange-500/50"
        >
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          >
            <Sparkles className="w-4 h-4 text-white" />
          </motion.div>
        </motion.div>
      )}

      {isCompleted && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="absolute inset-0 rounded-2xl border-2 border-orange-500/50 pointer-events-none"
        />
      )}

      {/* Motivational Prompts */}
      <MotivationalPrompts goal={goal} onDismiss={handleMotivationDismiss} />

      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className={`px-2.5 py-1 rounded-lg text-xs font-medium ${categoryColors[goal.category]}`}>
            {goal.category}
          </span>
          <span className="text-lg">{horizonIcons[goal.time_horizon]}</span>
        </div>
        
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={() => onEdit(goal)}
            className="p-1.5 hover:bg-white/10 rounded-lg transition-colors"
          >
            <Pencil className="w-4 h-4 text-gray-400" />
          </button>
          <button
            onClick={() => onDelete(goal.id)}
            className="p-1.5 hover:bg-red-500/20 rounded-lg transition-colors"
          >
            <Trash2 className="w-4 h-4 text-red-400" />
          </button>
        </div>
      </div>

      <h3 className={`text-lg font-semibold text-white mb-2 ${isCompleted ? 'line-through opacity-60' : ''}`}>
        {goal.title}
      </h3>
      
      {goal.description && (
        <p className="text-sm text-gray-400 mb-4 line-clamp-2">{goal.description}</p>
      )}

      {/* Progress Bar */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-sm text-gray-400">Progress</span>
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-orange-500">{goal.progress || 0}%</span>
            {isCompleted && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 300 }}
              >
                <CheckCircle2 className="w-4 h-4 text-orange-500" />
              </motion.div>
            )}
          </div>
        </div>
        <div className="h-2.5 bg-white/5 rounded-full overflow-hidden relative">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${goal.progress || 0}%` }}
            transition={{ duration: 0.8, delay: delay + 0.2, ease: "easeOut" }}
            className={`h-full rounded-full relative ${
              isCompleted 
                ? 'bg-gradient-to-r from-orange-500 via-orange-400 to-yellow-400' 
                : 'bg-gradient-to-r from-orange-600 to-orange-500'
            }`}
          >
            {goal.progress > 0 && (
              <motion.div
                animate={{ 
                  x: ['-100%', '200%'],
                  opacity: [0, 1, 0]
                }}
                transition={{ 
                  duration: 2, 
                  repeat: Infinity,
                  ease: "linear"
                }}
                className="absolute inset-0 w-1/3 bg-gradient-to-r from-transparent via-white/40 to-transparent"
              />
            )}
          </motion.div>
        </div>
      </div>

      {/* Activity Indicator */}
      {goal.work_dates && goal.work_dates.length > 0 && (
        <motion.button
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: delay + 0.3 }}
          onClick={() => setShowCalendar(!showCalendar)}
          className="flex items-center gap-2 mb-4 px-3 py-2 bg-white/5 hover:bg-white/10 rounded-lg transition-all w-full"
        >
          <TrendingUp className="w-3.5 h-3.5 text-orange-500" />
          <span className="text-xs text-gray-400">
            {goal.work_dates.length} active {goal.work_dates.length === 1 ? 'day' : 'days'}
          </span>
          <motion.div
            animate={{ rotate: showCalendar ? 180 : 0 }}
            className="ml-auto"
          >
            <Calendar className="w-3.5 h-3.5 text-gray-500" />
          </motion.div>
        </motion.button>
      )}

      <AnimatePresence>
        {showCalendar && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mb-4 overflow-hidden"
          >
            <GoalCalendar goal={goal} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Achievement Engine - Expandable */}
      <motion.button
        onClick={() => setShowDetails(!showDetails)}
        className="flex items-center justify-center gap-2 w-full py-2 px-3 bg-orange-500/10 hover:bg-orange-500/20 border border-orange-500/20 rounded-lg transition-all mb-3"
      >
        <Target className="w-4 h-4 text-orange-400" />
        <span className="text-sm text-orange-400 font-medium">Achievement Engine</span>
        <motion.div
          animate={{ rotate: showDetails ? 180 : 0 }}
          transition={{ duration: 0.2 }}
        >
          <ChevronDown className="w-4 h-4 text-orange-400" />
        </motion.div>
      </motion.button>

      <AnimatePresence>
        {showDetails && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-4 mb-4 overflow-hidden"
          >
            {/* Progress Visualization */}
            <GoalProgressVisualizer goal={goal} />

            {/* Action Steps */}
            <div className="bg-white/5 border border-white/10 rounded-xl p-4">
              <GoalStepsManager goal={goal} onUpdateGoal={handleUpdateGoal} />
            </div>

            {/* Integrations */}
            <div className="bg-white/5 border border-white/10 rounded-xl p-4">
              <GoalIntegrations 
                goal={goal} 
                onUpdateGoal={handleUpdateGoal}
                tasks={tasks}
                transactions={transactions}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer Info */}
      <div className="flex items-center gap-4 text-xs text-gray-500 flex-wrap">
        <div className="flex items-center gap-1">
          <Flag className={`w-3.5 h-3.5 ${priorityColors[goal.priority]}`} />
          <span className="capitalize">{goal.priority}</span>
        </div>
        <div className="flex items-center gap-1">
          <Clock className="w-3.5 h-3.5" />
          <span className="capitalize">{goal.time_horizon.replace('-', ' ')}</span>
        </div>
        {goal.deadline && (
          <div className="flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5" />
            <span>{format(new Date(goal.deadline), 'MMM d')}</span>
          </div>
        )}
      </div>
    </motion.div>
  );
}