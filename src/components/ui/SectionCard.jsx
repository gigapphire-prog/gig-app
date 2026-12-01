import React from 'react';
import { motion } from 'framer-motion';

export default function SectionCard({ title, description, icon: Icon, pageName, delay = 0, stats }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay }}
      whileHover={{ scale: 1.02, y: -4 }}
      className="h-full"
    >
      <div className="group relative bg-gradient-to-br from-white/[0.07] to-white/[0.02] backdrop-blur-sm border border-white/10 rounded-3xl p-6 hover:border-orange-500/50 transition-all duration-500 hover:shadow-2xl hover:shadow-orange-500/20 overflow-hidden h-full">
                <div className="absolute inset-0 bg-gradient-to-br from-orange-500/0 to-orange-500/0 group-hover:from-orange-500/8 group-hover:to-transparent transition-all duration-500" />

                {/* Animated accent line */}
                <motion.div
                  className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-orange-500 to-orange-600"
                  initial={{ scaleX: 0 }}
                  whileHover={{ scaleX: 1 }}
                  transition={{ duration: 0.3 }}
                />
          
          <div className="relative z-10">
            <div className="flex items-start justify-between mb-4">
              <motion.div 
                className="p-3 bg-orange-500/10 rounded-2xl group-hover:bg-orange-500/20 transition-colors duration-300"
                whileHover={{ rotate: [0, -10, 10, 0], scale: 1.1 }}
                transition={{ duration: 0.4 }}
              >
                {Icon && <Icon className="w-6 h-6 text-orange-500" />}
              </motion.div>
            </div>
            
            <h3 className="text-xl font-semibold text-white mb-2 group-hover:text-orange-50 transition-colors">
              {title}
            </h3>
            <p className="text-sm text-gray-400 leading-relaxed mb-4">
              {description}
            </p>
            
            {stats && (
              <div className="flex items-center gap-4 pt-4 border-t border-white/5">
                {stats.map((stat, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="text-lg font-semibold text-orange-500">{stat.value}</span>
                    <span className="text-xs text-gray-500">{stat.label}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
    </motion.div>
  );
}