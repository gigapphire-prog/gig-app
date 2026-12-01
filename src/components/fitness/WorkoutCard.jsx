import React from 'react';
import { motion } from 'framer-motion';
import { Clock, Flame, Pencil, Trash2 } from 'lucide-react';
import { format } from 'date-fns';

const typeEmojis = {
  cardio: '🏃',
  strength: '💪',
  flexibility: '🧘',
  sports: '⚽',
  walking: '🚶',
  swimming: '🏊',
  cycling: '🚴',
  yoga: '🧘',
  other: '📋'
};

const intensityColors = {
  light: 'bg-green-500/20 text-green-400',
  moderate: 'bg-orange-500/20 text-orange-400',
  intense: 'bg-red-500/20 text-red-400'
};

export default function WorkoutCard({ workout, onEdit, onDelete, delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4, delay }}
      className="flex items-center gap-4 p-4 bg-white/[0.03] border border-white/10 rounded-xl hover:border-orange-500/30 transition-all duration-300 group"
    >
      {/* Type Icon */}
      <div className="text-3xl">
        {typeEmojis[workout.type] || '📋'}
      </div>

      {/* Info */}
      <div className="flex-1">
        <div className="flex items-center gap-2 mb-1">
          <h3 className="text-base font-semibold text-white capitalize">{workout.type}</h3>
          <span className={`px-2 py-0.5 rounded-md text-xs font-medium ${intensityColors[workout.intensity]}`}>
            {workout.intensity}
          </span>
        </div>
        <div className="flex items-center gap-4 text-sm text-gray-500">
          <span className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            {workout.duration_minutes} min
          </span>
          <span>{format(new Date(workout.date), 'MMM d, yyyy')}</span>
        </div>
        {workout.notes && (
          <p className="text-sm text-gray-400 mt-2 line-clamp-1">{workout.notes}</p>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={() => onEdit(workout)}
          className="p-1.5 hover:bg-white/10 rounded-lg transition-colors"
        >
          <Pencil className="w-4 h-4 text-gray-400" />
        </button>
        <button
          onClick={() => onDelete(workout.id)}
          className="p-1.5 hover:bg-red-500/20 rounded-lg transition-colors"
        >
          <Trash2 className="w-4 h-4 text-red-400" />
        </button>
      </div>
    </motion.div>
  );
}