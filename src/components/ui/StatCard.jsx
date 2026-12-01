import React from 'react';
import { motion } from 'framer-motion';

export default function StatCard({ title, value, subtitle, icon: Icon, progress, delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
      whileHover={{ scale: 1.02, y: -2 }}
      className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-5 hover:border-orange-500/40 hover:shadow-lg hover:shadow-orange-500/10 transition-all duration-300 overflow-hidden"
    >
      <div className="flex items-start justify-between mb-3">
        <div className="p-2.5 bg-orange-500/10 rounded-xl group-hover:bg-orange-500/20 transition-colors">
          {Icon && <Icon className="w-5 h-5 text-orange-500" />}
        </div>
        {subtitle && (
          <span className="text-xs text-gray-500 font-medium whitespace-nowrap">{subtitle}</span>
        )}
      </div>
      <p className="text-sm text-gray-400 mb-1 truncate">{title}</p>
      <p className="text-2xl font-semibold text-white tracking-tight truncate">{value}</p>
      {progress !== undefined && (
        <div className="mt-3">
          <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 1, delay: delay + 0.3 }}
              className="h-full bg-gradient-to-r from-orange-500 to-orange-400 rounded-full"
            />
          </div>
          <p className="text-xs text-gray-500 mt-1.5">{progress}% complete</p>
        </div>
      )}
    </motion.div>
  );
}