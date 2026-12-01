import React from 'react';
import { motion } from 'framer-motion';

export default function MonthView({ events, currentDate, onDateClick, onEventClick }) {
  const getDaysInMonth = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();
    
    return { daysInMonth, startingDayOfWeek };
  };

  const { daysInMonth, startingDayOfWeek } = getDaysInMonth(currentDate);

  const getEventsForDay = (day) => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    
    return events.filter(event => {
      const eventDateStr = event.start_date.split('T')[0];
      return eventDateStr === dateStr;
    });
  };

  const isToday = (day) => {
    const today = new Date();
    const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
    return date.toDateString() === today.toDateString();
  };

  const colorClasses = {
    orange: 'bg-orange-500',
    red: 'bg-red-500',
    green: 'bg-green-500',
    blue: 'bg-blue-500',
    purple: 'bg-purple-500',
    yellow: 'bg-yellow-500',
    gray: 'bg-gray-500'
  };

  return (
    <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6">
      <div className="grid grid-cols-7 gap-2">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <div key={day} className="text-center text-sm text-gray-500 py-2 font-medium">
            {day}
          </div>
        ))}

        {Array.from({ length: startingDayOfWeek }).map((_, i) => (
          <div key={`empty-${i}`} className="aspect-square" />
        ))}

        {Array.from({ length: daysInMonth }).map((_, i) => {
          const day = i + 1;
          const dayEvents = getEventsForDay(day);
          
          return (
            <motion.div
              key={day}
              whileHover={{ scale: 1.05 }}
              className={`aspect-square p-2 rounded-xl border transition-all cursor-pointer ${
                isToday(day)
                  ? 'border-orange-500 bg-orange-500/10'
                  : dayEvents.length > 0
                  ? 'border-white/20 bg-white/5 hover:border-orange-500/50 hover:bg-white/10'
                  : 'border-white/10 bg-white/[0.02] hover:bg-white/5'
              }`}
              onClick={() => onDateClick(new Date(currentDate.getFullYear(), currentDate.getMonth(), day))}
            >
              <div className="flex flex-col h-full">
                <span className={`text-sm ${isToday(day) ? 'text-orange-400 font-bold' : 'text-white'}`}>
                  {day}
                </span>
                <div className="flex-1 mt-1 space-y-0.5 overflow-hidden">
                  {dayEvents.slice(0, 3).map((event, idx) => (
                    <div
                      key={idx}
                      onClick={(e) => { e.stopPropagation(); onEventClick(event); }}
                      className={`text-[10px] px-1.5 py-0.5 rounded truncate ${colorClasses[event.color]} text-white cursor-pointer hover:opacity-80`}
                    >
                      {event.title}
                    </div>
                  ))}
                  {dayEvents.length > 3 && (
                    <div className="text-[10px] text-gray-400 px-1.5">+{dayEvents.length - 3} more</div>
                  )}
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}