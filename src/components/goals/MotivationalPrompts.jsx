import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, X, TrendingUp, Zap, Target } from 'lucide-react';
import { differenceInDays } from 'date-fns';

export default function MotivationalPrompts({ goal, onDismiss }) {
  const [showPrompt, setShowPrompt] = useState(false);
  const [message, setMessage] = useState('');
  const [icon, setIcon] = useState(Sparkles);

  useEffect(() => {
    // Check if we should show a prompt
    const lastMotivation = goal.last_motivation_date 
      ? new Date(goal.last_motivation_date) 
      : new Date(0);
    const daysSinceLastMotivation = differenceInDays(new Date(), lastMotivation);

    if (daysSinceLastMotivation < 1) return; // Don't show more than once per day

    const steps = goal.steps || [];
    const completedSteps = steps.filter(s => s.completed).length;
    const workDates = goal.work_dates || [];
    const workedToday = workDates.some(date => 
      differenceInDays(new Date(), new Date(date)) === 0
    );

    // Generate appropriate message
    if (goal.progress === 0 && daysSinceLastMotivation > 3) {
      setMessage(`Time to get started on "${goal.title}"! Take the first step today.`);
      setIcon(Target);
      setShowPrompt(true);
    } else if (goal.progress > 0 && goal.progress < 30 && daysSinceLastMotivation > 2) {
      setMessage(`Great start on "${goal.title}"! Keep the momentum going!`);
      setIcon(Zap);
      setShowPrompt(true);
    } else if (goal.progress >= 50 && goal.progress < 100 && daysSinceLastMotivation > 2) {
      setMessage(`You're halfway there on "${goal.title}"! The finish line is in sight!`);
      setIcon(TrendingUp);
      setShowPrompt(true);
    } else if (goal.progress >= 80 && goal.progress < 100) {
      setMessage(`Almost there! Just ${100 - goal.progress}% left on "${goal.title}"!`);
      setIcon(Sparkles);
      setShowPrompt(true);
    } else if (!workedToday && workDates.length > 0 && daysSinceLastMotivation > 1) {
      setMessage(`Haven't worked on "${goal.title}" today. A little progress goes a long way!`);
      setIcon(Target);
      setShowPrompt(true);
    } else if (goal.deadline) {
      const daysUntil = differenceInDays(new Date(goal.deadline), new Date());
      if (daysUntil <= 7 && daysUntil > 0 && goal.progress < 100) {
        setMessage(`⏰ Only ${daysUntil} days left for "${goal.title}"! Time to focus!`);
        setIcon(Zap);
        setShowPrompt(true);
      }
    }
  }, [goal]);

  const handleDismiss = () => {
    setShowPrompt(false);
    if (onDismiss) {
      onDismiss(new Date().toISOString().split('T')[0]);
    }
  };

  const IconComponent = icon;

  return (
    <AnimatePresence>
      {showPrompt && (
        <motion.div
          initial={{ opacity: 0, y: -10, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.95 }}
          className="bg-gradient-to-br from-orange-500/20 to-orange-600/10 border border-orange-500/30 rounded-xl p-4 mb-4"
        >
          <div className="flex items-start gap-3">
            <div className="p-2 bg-orange-500/20 rounded-lg">
              <IconComponent className="w-5 h-5 text-orange-400" />
            </div>
            <div className="flex-1">
              <p className="text-sm text-white">{message}</p>
            </div>
            <button
              onClick={handleDismiss}
              className="p-1 hover:bg-white/10 rounded transition-colors"
            >
              <X className="w-4 h-4 text-gray-400" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}