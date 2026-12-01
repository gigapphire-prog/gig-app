import React from 'react';
import { motion } from 'framer-motion';

export default function WeekView({ events, currentDate, onEventClick }) {
  const getWeekDays = (date) => {
    const start = new Date(date);
    start.setDate(start.getDate() - start.getDay());
    
    const days = [];
    for (let i = 0; i < 7; i++) {
      const day = new Date(start);
      day.setDate(start.getDate() + i);
      days.push(day);
    }
    return days;
  };

  const weekDays = getWeekDays(currentDate);
  const hours = Array.from({ length: 24 }, (_, i) => i);

  const getEventsForDayAndHour = (date, hour) => {
    const dateStr = date.toISOString().split('T')[0];
    
    return events.filter(event => {
      const eventDate = new Date(event.start_date);
      const eventDateStr = eventDate.toISOString().split('T')[0];
      const eventHour = eventDate.getHours();
      
      return eventDateStr === dateStr && eventHour === hour;
    });
  };

  const isToday = (date) => {
    const today = new Date();
    return date.toDateString() === today.toDateString();
  };

  const colorClasses = {
    orange: 'bg-orange-500/80 border-orange-500',
    red: 'bg-red-500/80 border-red-500',
    green: 'bg-green-500/80 border-green-500',
    blue: 'bg-blue-500/80 border-blue-500',
    purple: 'bg-purple-500/80 border-purple-500',
    yellow: 'bg-yellow-500/80 border-yellow-500',
    gray: 'bg-gray-500/80 border-gray-500'
  };

  return (
    <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 overflow-x-auto">
      <div className="min-w-[800px]">
        <div className="grid grid-cols-8 gap-2 mb-2">
          <div className="text-sm text-gray-500">Time</div>
          {weekDays.map((day, i) => (
            <div key={i} className={`text-center ${isToday(day) ? 'text-orange-400 font-bold' : 'text-white'}`}>
              <div className="text-xs text-gray-500">{day.toLocaleDateString('en', { weekday: 'short' })}</div>
              <div className="text-sm">{day.getDate()}</div>
            </div>
          ))}
        </div>

        <div className="max-h-[600px] overflow-y-auto">
          {hours.map(hour => (
            <div key={hour} className="grid grid-cols-8 gap-2 border-t border-white/5">
              <div className="py-2 text-xs text-gray-500">
                {hour.toString().padStart(2, '0')}:00
              </div>
              {weekDays.map((day, i) => {
                const hourEvents = getEventsForDayAndHour(day, hour);
                return (
                  <div key={i} className="py-2 min-h-[50px]">
                    {hourEvents.map((event, idx) => (
                      <motion.div
                        key={idx}
                        whileHover={{ scale: 1.05 }}
                        onClick={() => onEventClick(event)}
                        className={`text-xs px-2 py-1 rounded border mb-1 cursor-pointer ${colorClasses[event.color]}`}
                      >
                        {event.title}
                      </motion.div>
                    ))}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}