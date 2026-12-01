import React from 'react';
import { motion } from 'framer-motion';
import { Calendar, Clock, AlertCircle, Edit2, Trash2 } from 'lucide-react';
import { format } from 'date-fns';

export default function ListView({ events, onEventClick, onEventDelete }) {
  const sortedEvents = [...events].sort((a, b) => new Date(a.start_date) - new Date(b.start_date));

  const colorClasses = {
    orange: 'bg-orange-500/20 border-orange-500/50 text-orange-400',
    red: 'bg-red-500/20 border-red-500/50 text-red-400',
    green: 'bg-green-500/20 border-green-500/50 text-green-400',
    blue: 'bg-blue-500/20 border-blue-500/50 text-blue-400',
    purple: 'bg-purple-500/20 border-purple-500/50 text-purple-400',
    yellow: 'bg-yellow-500/20 border-yellow-500/50 text-yellow-400',
    gray: 'bg-gray-500/20 border-gray-500/50 text-gray-400'
  };

  const priorityColors = {
    low: 'text-blue-400',
    medium: 'text-yellow-400',
    high: 'text-red-400'
  };

  const categoryIcons = {
    event: '📅',
    reminder: '⏰',
    meeting: '🤝',
    deadline: '📌',
    birthday: '🎂',
    holiday: '🎉',
    other: '📝'
  };

  return (
    <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6">
      <div className="space-y-3 max-h-[700px] overflow-y-auto">
        {sortedEvents.length === 0 ? (
          <div className="text-center py-12">
            <Calendar className="w-12 h-12 text-gray-600 mx-auto mb-3" />
            <p className="text-gray-400">No events scheduled</p>
          </div>
        ) : (
          sortedEvents.map((event, idx) => (
            <motion.div
              key={event.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className={`border rounded-xl p-4 ${colorClasses[event.color]} hover:opacity-80 transition-all`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xl">{categoryIcons[event.category]}</span>
                    <h4 className="font-semibold text-white">{event.title}</h4>
                    {event.reminder && <AlertCircle className="w-4 h-4 text-yellow-400" />}
                  </div>
                  
                  {event.description && (
                    <p className="text-sm text-gray-300 mb-2">{event.description}</p>
                  )}
                  
                  <div className="flex items-center gap-4 text-xs text-gray-400">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {format(new Date(event.start_date), 'MMM d, yyyy')}
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {format(new Date(event.start_date), 'HH:mm')}
                    </div>
                    <span className={`${priorityColors[event.priority]} uppercase font-medium`}>
                      {event.priority}
                    </span>
                  </div>
                </div>
                
                <div className="flex gap-2">
                  <button
                    onClick={() => onEventClick(event)}
                    className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                  >
                    <Edit2 className="w-4 h-4 text-gray-400" />
                  </button>
                  <button
                    onClick={() => onEventDelete(event.id)}
                    className="p-2 hover:bg-red-500/20 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4 text-red-400" />
                  </button>
                </div>
              </div>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}