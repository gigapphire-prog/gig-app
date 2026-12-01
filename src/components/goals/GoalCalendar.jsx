import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function GoalCalendar({ goal }) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  
  const workDates = goal.work_dates || [];
  
  const getDaysInMonth = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();
    
    return { daysInMonth, startingDayOfWeek, year, month };
  };
  
  const { daysInMonth, startingDayOfWeek, year, month } = getDaysInMonth(currentMonth);
  
  const isWorkDate = (day) => {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return workDates.includes(dateStr);
  };
  
  const isToday = (day) => {
    const today = new Date();
    return day === today.getDate() && 
           month === today.getMonth() && 
           year === today.getFullYear();
  };
  
  const previousMonth = () => {
    setCurrentMonth(new Date(year, month - 1, 1));
  };
  
  const nextMonth = () => {
    setCurrentMonth(new Date(year, month + 1, 1));
  };
  
  const monthName = currentMonth.toLocaleString('default', { month: 'long', year: 'numeric' });
  
  const days = [];
  for (let i = 0; i < startingDayOfWeek; i++) {
    days.push(<div key={`empty-${i}`} className="aspect-square" />);
  }
  
  for (let day = 1; day <= daysInMonth; day++) {
    const isWork = isWorkDate(day);
    const isCurrent = isToday(day);
    
    days.push(
      <motion.div
        key={day}
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.2, delay: day * 0.01 }}
        className={`aspect-square flex items-center justify-center rounded-lg text-sm transition-all ${
          isWork
            ? 'bg-gradient-to-br from-orange-500 to-orange-600 text-white font-semibold shadow-lg shadow-orange-500/30'
            : isCurrent
            ? 'bg-white/10 text-white border border-white/20'
            : 'text-gray-400 hover:bg-white/5'
        }`}
      >
        {day}
        {isWork && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="absolute w-1 h-1 bg-white rounded-full -bottom-0.5"
          />
        )}
      </motion.div>
    );
  }
  
  const workDaysThisMonth = workDates.filter(dateStr => {
    const [y, m] = dateStr.split('-').map(Number);
    return y === year && m === month + 1;
  }).length;
  
  return (
    <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <CalendarIcon className="w-4 h-4 text-orange-500" />
          <h3 className="text-sm font-semibold text-white">Activity Calendar</h3>
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-400">
          <span className="bg-orange-500/20 px-2 py-1 rounded">
            {workDaysThisMonth} days
          </span>
        </div>
      </div>
      
      <div className="flex items-center justify-between mb-4">
        <Button
          onClick={previousMonth}
          variant="ghost"
          size="sm"
          className="h-8 w-8 p-0 hover:bg-white/10"
        >
          <ChevronLeft className="w-4 h-4 text-gray-400" />
        </Button>
        <span className="text-sm font-medium text-white">{monthName}</span>
        <Button
          onClick={nextMonth}
          variant="ghost"
          size="sm"
          className="h-8 w-8 p-0 hover:bg-white/10"
        >
          <ChevronRight className="w-4 h-4 text-gray-400" />
        </Button>
      </div>
      
      <div className="grid grid-cols-7 gap-1 mb-2">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, i) => (
          <div key={i} className="text-center text-xs text-gray-500 font-medium py-1">
            {day}
          </div>
        ))}
      </div>
      
      <div className="grid grid-cols-7 gap-1 relative">
        {days}
      </div>
      
      <div className="mt-4 pt-4 border-t border-white/10">
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-gradient-to-br from-orange-500 to-orange-600" />
            <span className="text-gray-400">Work day</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded border border-white/20 bg-white/10" />
            <span className="text-gray-400">Today</span>
          </div>
        </div>
      </div>
    </div>
  );
}