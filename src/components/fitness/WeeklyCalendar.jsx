import React from 'react';
import { motion } from 'framer-motion';
import { format, startOfWeek, addDays, isSameDay } from 'date-fns';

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

export default function WeeklyCalendar({ workouts, onDayClick }) {
  const today = new Date();
  const weekStart = startOfWeek(today, { weekStartsOn: 1 });
  
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const getWorkoutsForDay = (day) => {
    return workouts.filter(w => isSameDay(new Date(w.date), day));
  };

  return (
    <div className="grid grid-cols-7 gap-2">
      {days.map((day, index) => {
        const dayWorkouts = getWorkoutsForDay(day);
        const isToday = isSameDay(day, today);
        const hasWorkout = dayWorkouts.length > 0;

        return (
          <motion.button
            key={day.toISOString()}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            onClick={() => onDayClick(day)}
            className={`
              relative p-3 rounded-xl text-center transition-all duration-300
              ${isToday ? 'bg-orange-500/20 border-orange-500/50' : 'bg-white/[0.03] border-white/10'}
              ${hasWorkout ? 'ring-2 ring-green-500/30' : ''}
              border hover:border-orange-500/30 hover:bg-white/[0.05]
            `}
          >
            <p className="text-xs text-gray-500 mb-1">{format(day, 'EEE')}</p>
            <p className={`text-lg font-semibold ${isToday ? 'text-orange-500' : 'text-white'}`}>
              {format(day, 'd')}
            </p>
            {hasWorkout && (
              <div className="flex justify-center gap-0.5 mt-2 flex-wrap">
                {dayWorkouts.slice(0, 3).map((w, i) => (
                  <span key={i} className="text-sm">
                    {typeEmojis[w.type]}
                  </span>
                ))}
              </div>
            )}
            {hasWorkout && (
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full" />
            )}
          </motion.button>
        );
      })}
    </div>
  );
}