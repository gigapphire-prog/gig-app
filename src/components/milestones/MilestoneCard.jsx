import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { Calendar, Edit2, Trash2, Pin } from 'lucide-react';

const colorThemes = {
  orange: {
    gradient: 'from-orange-500/20 to-orange-600/10',
    border: 'border-orange-500/30',
    text: 'text-orange-400',
    shadow: 'shadow-orange-500/20',
    pin: 'text-orange-500'
  },
  red: {
    gradient: 'from-red-500/20 to-red-600/10',
    border: 'border-red-500/30',
    text: 'text-red-400',
    shadow: 'shadow-red-500/20',
    pin: 'text-red-500'
  },
  yellow: {
    gradient: 'from-yellow-500/20 to-yellow-600/10',
    border: 'border-yellow-500/30',
    text: 'text-yellow-400',
    shadow: 'shadow-yellow-500/20',
    pin: 'text-yellow-500'
  },
  green: {
    gradient: 'from-green-500/20 to-green-600/10',
    border: 'border-green-500/30',
    text: 'text-green-400',
    shadow: 'shadow-green-500/20',
    pin: 'text-green-500'
  },
  blue: {
    gradient: 'from-blue-500/20 to-blue-600/10',
    border: 'border-blue-500/30',
    text: 'text-blue-400',
    shadow: 'shadow-blue-500/20',
    pin: 'text-blue-500'
  },
  purple: {
    gradient: 'from-purple-500/20 to-purple-600/10',
    border: 'border-purple-500/30',
    text: 'text-purple-400',
    shadow: 'shadow-purple-500/20',
    pin: 'text-purple-500'
  },
  pink: {
    gradient: 'from-pink-500/20 to-pink-600/10',
    border: 'border-pink-500/30',
    text: 'text-pink-400',
    shadow: 'shadow-pink-500/20',
    pin: 'text-pink-500'
  },
  gray: {
    gradient: 'from-gray-500/20 to-gray-600/10',
    border: 'border-gray-500/30',
    text: 'text-gray-400',
    shadow: 'shadow-gray-500/20',
    pin: 'text-gray-500'
  }
};

export default function MilestoneCard({ milestone, index, onEdit, onDelete }) {
  const [isHovered, setIsHovered] = useState(false);
  const theme = colorThemes[milestone.color] || colorThemes.orange;
  
  // Random rotation for bulletin board effect
  const rotation = (index % 3 - 1) * 2;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.8, rotate: rotation - 10 }}
      animate={{ 
        opacity: 1, 
        scale: 1, 
        rotate: isHovered ? 0 : rotation,
        y: isHovered ? -8 : 0
      }}
      exit={{ opacity: 0, scale: 0.8, rotate: rotation + 10 }}
      transition={{ 
        type: "spring", 
        stiffness: 300, 
        damping: 25,
        delay: index * 0.05 
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="relative group cursor-pointer"
    >
      {/* Pin at the top */}
      <motion.div
        className="absolute -top-3 left-1/2 -translate-x-1/2 z-20"
        animate={{ 
          rotate: isHovered ? [0, -10, 10, 0] : 0,
          scale: isHovered ? 1.2 : 1
        }}
        transition={{ duration: 0.3 }}
      >
        <Pin className={`w-6 h-6 ${theme.pin} drop-shadow-lg`} fill="currentColor" />
      </motion.div>

      {/* Card */}
      <div className={`relative bg-gradient-to-br ${theme.gradient} backdrop-blur-sm border ${theme.border} rounded-2xl p-6 shadow-xl ${theme.shadow} overflow-hidden`}>
        {/* Background pattern */}
        <div className="absolute inset-0 opacity-5">
          <div className="absolute inset-0" style={{
            backgroundImage: 'repeating-linear-gradient(45deg, transparent, transparent 10px, rgba(255,255,255,0.1) 10px, rgba(255,255,255,0.1) 20px)'
          }} />
        </div>

        {/* Photo if available */}
        {milestone.photo_url && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="relative w-full h-40 mb-4 rounded-xl overflow-hidden"
          >
            <img
              src={milestone.photo_url}
              alt={milestone.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
          </motion.div>
        )}

        {/* Content */}
        <div className="relative z-10">
          {/* Category badge */}
          <div className="flex items-center gap-2 mb-3">
            <span className={`px-2 py-1 rounded-lg text-xs font-medium ${theme.text} bg-white/5 border ${theme.border}`}>
              {milestone.category}
            </span>
          </div>

          {/* Title */}
          <h3 className="text-xl font-bold text-white mb-2 line-clamp-2">
            {milestone.title}
          </h3>

          {/* Description */}
          {milestone.description && (
            <p className="text-gray-400 text-sm mb-4 line-clamp-3">
              {milestone.description}
            </p>
          )}

          {/* Date */}
          <div className={`flex items-center gap-2 ${theme.text} text-sm font-medium`}>
            <Calendar className="w-4 h-4" />
            <span>{format(new Date(milestone.date), 'MMMM d, yyyy')}</span>
          </div>
        </div>

        {/* Action buttons */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: isHovered ? 1 : 0, y: isHovered ? 0 : 10 }}
          className="absolute top-3 right-3 flex gap-2"
        >
          <button
            onClick={(e) => {
              e.stopPropagation();
              onEdit(milestone);
            }}
            className="p-2 bg-white/10 hover:bg-white/20 backdrop-blur-sm rounded-lg border border-white/20 transition-all"
          >
            <Edit2 className="w-4 h-4 text-white" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(milestone.id);
            }}
            className="p-2 bg-red-500/20 hover:bg-red-500/30 backdrop-blur-sm rounded-lg border border-red-500/30 transition-all"
          >
            <Trash2 className="w-4 h-4 text-red-400" />
          </button>
        </motion.div>
      </div>
    </motion.div>
  );
}