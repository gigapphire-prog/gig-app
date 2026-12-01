import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function BettingCalendar({ bets }) {
  const [currentDate, setCurrentDate] = useState(new Date());

  // Calculate daily P/L
  const getDailyPL = () => {
    const dailyPL = {};
    bets.forEach(bet => {
      const date = new Date(bet.date).toDateString();
      if (!dailyPL[date]) {
        dailyPL[date] = 0;
      }
      dailyPL[date] += bet.profit_loss || 0;
    });
    return dailyPL;
  };

  const dailyPL = getDailyPL();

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

  const previousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const getDayColor = (day) => {
    const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
    const dateString = date.toDateString();
    const pl = dailyPL[dateString];
    
    if (!pl || pl === 0) return 'bg-white/5';
    if (pl > 0) return 'bg-green-500/30 border-green-500/50';
    return 'bg-red-500/30 border-red-500/50';
  };

  const getDayPL = (day) => {
    const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
    const dateString = date.toDateString();
    return dailyPL[dateString] || 0;
  };

  const monthName = currentDate.toLocaleString('default', { month: 'long', year: 'numeric' });

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white/[0.03] border border-white/10 rounded-2xl p-6"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-orange-400" />
          <h3 className="text-sm font-medium text-gray-400">Daily Performance</h3>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={previousMonth}
            className="h-8 w-8 p-0 hover:bg-white/10"
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <span className="text-sm text-white font-medium min-w-[140px] text-center">{monthName}</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={nextMonth}
            className="h-8 w-8 p-0 hover:bg-white/10"
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 gap-1">
        {/* Day headers */}
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <div key={day} className="text-center text-xs text-gray-500 py-2">
            {day}
          </div>
        ))}

        {/* Empty cells for days before month starts */}
        {Array.from({ length: startingDayOfWeek }).map((_, i) => (
          <div key={`empty-${i}`} className="aspect-square" />
        ))}

        {/* Calendar days */}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const day = i + 1;
          const pl = getDayPL(day);
          const hasData = pl !== 0;

          return (
            <motion.div
              key={day}
              whileHover={hasData ? { scale: 1.1 } : {}}
              className="relative group"
            >
              <div
                className={`aspect-square flex items-center justify-center rounded-lg border transition-all ${getDayColor(day)} ${
                  hasData ? 'cursor-pointer border' : 'border-transparent'
                }`}
              >
                <span className={`text-xs ${hasData ? 'text-white font-medium' : 'text-gray-500'}`}>
                  {day}
                </span>
              </div>

              {/* Tooltip */}
              {hasData && (
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-black border border-white/20 rounded text-xs whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                  <span className={pl > 0 ? 'text-green-400' : 'text-red-400'}>
                    {pl > 0 ? '+' : ''}{pl.toFixed(2)}
                  </span>
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-4 mt-4 pt-4 border-t border-white/10">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-green-500/30 border border-green-500/50" />
          <span className="text-xs text-gray-400">Profit</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-red-500/30 border border-red-500/50" />
          <span className="text-xs text-gray-400">Loss</span>
        </div>
      </div>
    </motion.div>
  );
}