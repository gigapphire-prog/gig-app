import React from 'react';
import { motion } from 'framer-motion';
import { Trash2, ArrowRight, CheckCircle, Circle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { format, addDays } from 'date-fns';

export default function TaskItem({ task, onToggle, onDelete, onMoveToNextDay }) {
  const priorityColors = {
    low: 'border-blue-500/30 bg-blue-500/5',
    medium: 'border-orange-500/30 bg-orange-500/5',
    high: 'border-red-500/30 bg-red-500/5'
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      className={`flex items-center gap-3 p-4 border rounded-xl hover:border-white/20 transition-all group ${priorityColors[task.priority]} ${
        task.completed ? 'opacity-60' : ''
      }`}
    >
      <button
        onClick={() => onToggle(task)}
        className="flex-shrink-0"
      >
        {task.completed ? (
          <CheckCircle className="w-5 h-5 text-green-400" />
        ) : (
          <Circle className="w-5 h-5 text-gray-400 hover:text-orange-400 transition-colors" />
        )}
      </button>

      <div className="flex-1 min-w-0">
        <p className={`text-white font-medium ${task.completed ? 'line-through text-gray-500' : ''}`}>
          {task.title}
        </p>
        {task.description && (
          <p className="text-sm text-gray-500 mt-0.5">{task.description}</p>
        )}
      </div>

      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        {!task.completed && (
          <Button
            size="icon"
            variant="ghost"
            onClick={() => onMoveToNextDay(task)}
            className="h-8 w-8 hover:bg-orange-500/20"
            title="Move to next day"
          >
            <ArrowRight className="w-4 h-4 text-orange-400" />
          </Button>
        )}
        <Button
          size="icon"
          variant="ghost"
          onClick={() => onDelete(task.id)}
          className="h-8 w-8 hover:bg-red-500/20"
        >
          <Trash2 className="w-4 h-4 text-red-400" />
        </Button>
      </div>
    </motion.div>
  );
}