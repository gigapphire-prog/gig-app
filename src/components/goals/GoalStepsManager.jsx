import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, X, CheckCircle, Circle, Calendar, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { format } from 'date-fns';

export default function GoalStepsManager({ goal, onUpdateGoal }) {
  const [newStepTitle, setNewStepTitle] = useState('');
  const [newStepDate, setNewStepDate] = useState('');
  const steps = goal.steps || [];

  const handleAddStep = () => {
    if (!newStepTitle.trim()) return;
    
    const newStep = {
      id: Date.now().toString(),
      title: newStepTitle,
      completed: false,
      due_date: newStepDate || null
    };

    onUpdateGoal({
      ...goal,
      steps: [...steps, newStep]
    });

    setNewStepTitle('');
    setNewStepDate('');
  };

  const handleToggleStep = (stepId) => {
    const updatedSteps = steps.map(step => 
      step.id === stepId ? { ...step, completed: !step.completed } : step
    );
    
    const completedSteps = updatedSteps.filter(s => s.completed).length;
    const newProgress = steps.length > 0 ? Math.round((completedSteps / steps.length) * 100) : 0;

    onUpdateGoal({
      ...goal,
      steps: updatedSteps,
      progress: newProgress
    });
  };

  const handleDeleteStep = (stepId) => {
    const updatedSteps = steps.filter(step => step.id !== stepId);
    const completedSteps = updatedSteps.filter(s => s.completed).length;
    const newProgress = updatedSteps.length > 0 ? Math.round((completedSteps / updatedSteps.length) * 100) : goal.progress;

    onUpdateGoal({
      ...goal,
      steps: updatedSteps,
      progress: newProgress
    });
  };

  const completedCount = steps.filter(s => s.completed).length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-white">Action Steps</h3>
          <p className="text-xs text-gray-500">
            {completedCount} of {steps.length} completed
          </p>
        </div>
      </div>

      {/* Add Step Form */}
      <div className="flex gap-2">
        <Input
          value={newStepTitle}
          onChange={(e) => setNewStepTitle(e.target.value)}
          placeholder="Add a step..."
          className="bg-white/5 border-white/10 text-white text-sm"
          onKeyPress={(e) => e.key === 'Enter' && handleAddStep()}
        />
        <Input
          type="date"
          value={newStepDate}
          onChange={(e) => setNewStepDate(e.target.value)}
          className="bg-white/5 border-white/10 text-white text-sm w-40"
        />
        <Button
          onClick={handleAddStep}
          size="sm"
          className="bg-orange-500 hover:bg-orange-600"
        >
          <Plus className="w-4 h-4" />
        </Button>
      </div>

      {/* Steps List */}
      <AnimatePresence>
        {steps.length > 0 ? (
          <div className="space-y-2">
            {steps.map((step) => (
              <motion.div
                key={step.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="flex items-center gap-3 p-3 bg-white/5 rounded-lg border border-white/10 group"
              >
                <button onClick={() => handleToggleStep(step.id)}>
                  {step.completed ? (
                    <CheckCircle className="w-4 h-4 text-green-400" />
                  ) : (
                    <Circle className="w-4 h-4 text-gray-400 hover:text-orange-400 transition-colors" />
                  )}
                </button>
                <div className="flex-1">
                  <p className={`text-sm ${step.completed ? 'line-through text-gray-500' : 'text-white'}`}>
                    {step.title}
                  </p>
                  {step.due_date && (
                    <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                      <Calendar className="w-3 h-3" />
                      {format(new Date(step.due_date), 'MMM d, yyyy')}
                    </p>
                  )}
                </div>
                <button
                  onClick={() => handleDeleteStep(step.id)}
                  className="opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Trash2 className="w-3.5 h-3.5 text-red-400 hover:text-red-300" />
                </button>
              </motion.div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-500 text-center py-4">
            Break this goal into actionable steps
          </p>
        )}
      </AnimatePresence>
    </div>
  );
}