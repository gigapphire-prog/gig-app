import React from 'react';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { Calendar, Edit2, Trash2 } from 'lucide-react';

const colorThemes = {
  orange: 'from-orange-500 to-orange-600',
  red: 'from-red-500 to-red-600',
  yellow: 'from-yellow-500 to-yellow-600',
  green: 'from-green-500 to-green-600',
  blue: 'from-blue-500 to-blue-600',
  purple: 'from-purple-500 to-purple-600',
  pink: 'from-pink-500 to-pink-600',
  gray: 'from-gray-500 to-gray-600'
};

export default function TimelineView({ milestones, onEdit, onDelete }) {
  // Group milestones by year
  const milestonesByYear = milestones.reduce((acc, milestone) => {
    const year = new Date(milestone.date).getFullYear();
    if (!acc[year]) acc[year] = [];
    acc[year].push(milestone);
    return acc;
  }, {});

  const years = Object.keys(milestonesByYear).sort((a, b) => b - a);

  return (
    <div className="relative">
      {/* Timeline line - Desktop */}
      <div className="hidden md:block absolute left-1/2 top-0 bottom-0 w-0.5 bg-gradient-to-b from-orange-500/50 via-orange-500/20 to-transparent" />

      {/* Timeline line - Mobile */}
      <div className="md:hidden absolute left-6 top-0 bottom-0 w-0.5 bg-gradient-to-b from-orange-500/50 via-orange-500/20 to-transparent" />

      {years.map((year, yearIndex) => (
        <motion.div
          key={year}
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: yearIndex * 0.1 }}
          className="mb-12 last:mb-0"
        >
          {/* Year marker */}
          <div className="flex items-center gap-4 mb-8">
            <div className="md:w-1/2 md:text-right">
              <motion.div
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                transition={{ delay: yearIndex * 0.1 + 0.2 }}
                className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-orange-500 to-orange-600 rounded-full shadow-lg shadow-orange-500/30"
              >
                <Calendar className="w-5 h-5 text-white" />
                <span className="text-2xl font-bold text-white">{year}</span>
              </motion.div>
            </div>
          </div>

          {/* Milestones for this year */}
          <div className="space-y-8">
            {milestonesByYear[year].map((milestone, index) => {
              const isEven = index % 2 === 0;
              const theme = colorThemes[milestone.color] || colorThemes.orange;

              return (
                <motion.div
                  key={milestone.id}
                  initial={{ opacity: 0, x: isEven ? -30 : 30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: yearIndex * 0.1 + index * 0.05 }}
                  className={`relative flex items-center ${
                    isEven ? 'md:flex-row' : 'md:flex-row-reverse'
                  } flex-row`}
                >
                  {/* Desktop layout */}
                  <div className="hidden md:block md:w-1/2" />
                  
                  {/* Timeline dot */}
                  <div className="absolute left-6 md:left-1/2 -translate-x-1/2 z-10">
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: yearIndex * 0.1 + index * 0.05 + 0.2, type: "spring" }}
                      className={`w-4 h-4 rounded-full bg-gradient-to-br ${theme} shadow-lg ring-4 ring-[#0a0a0a]`}
                    />
                  </div>

                  {/* Content card */}
                  <div className={`w-full md:w-1/2 ml-12 md:ml-0 ${
                    isEven ? 'md:pl-12' : 'md:pr-12'
                  }`}>
                    <motion.div
                      whileHover={{ scale: 1.03, y: -2, rotate: isEven ? 0.5 : -0.5 }}
                      className="group relative bg-gradient-to-br from-white/[0.08] to-white/[0.03] backdrop-blur-md border border-white/10 rounded-xl p-4 hover:border-orange-500/40 hover:shadow-lg hover:shadow-orange-500/10 transition-all max-w-xs"
                      style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.3)' }}
                    >
                      {/* Photo if available */}
                      {milestone.photo_url && (
                        <div className="relative w-full h-24 mb-3 rounded-lg overflow-hidden">
                          <img
                            src={milestone.photo_url}
                            alt={milestone.title}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                        </div>
                      )}

                      {/* Date badge */}
                      <div className="flex items-center gap-1.5 mb-2 flex-wrap">
                        <span className="px-2 py-0.5 rounded text-[10px] font-medium text-orange-400 bg-orange-500/10 border border-orange-500/30">
                          {format(new Date(milestone.date), 'MMM d, yyyy')}
                        </span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-medium text-gray-400 bg-white/5 border border-white/10">
                          {milestone.category}
                        </span>
                      </div>

                      {/* Title */}
                      <h3 className="text-sm font-semibold text-white mb-1.5 line-clamp-2">
                        {milestone.title}
                      </h3>

                      {/* Description */}
                      {milestone.description && (
                        <p className="text-gray-400 text-xs mb-3 line-clamp-2">
                          {milestone.description}
                        </p>
                      )}

                      {/* Action buttons */}
                      <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => onEdit(milestone)}
                          className="p-1.5 bg-white/10 hover:bg-white/20 rounded-md border border-white/20 transition-all"
                        >
                          <Edit2 className="w-3 h-3 text-white" />
                        </button>
                        <button
                          onClick={() => onDelete(milestone.id)}
                          className="p-1.5 bg-red-500/20 hover:bg-red-500/30 rounded-md border border-red-500/30 transition-all"
                        >
                          <Trash2 className="w-3 h-3 text-red-400" />
                        </button>
                      </div>

                      {/* Connector line to dot */}
                      <div className={`hidden md:block absolute top-6 ${
                        isEven ? '-left-12' : '-right-12'
                      } w-12 h-0.5 bg-gradient-to-r ${
                        isEven ? 'from-orange-500/30 to-transparent' : 'from-transparent to-orange-500/30'
                      }`} />
                    </motion.div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </motion.div>
      ))}
    </div>
  );
}