import React, { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { haptics } from '@/components/utils/haptics';
import { playClickSound } from '@/components/utils/audioContext';

export default function DockStats({ stats }) {
  const navigate = useNavigate();
  const [hoveredIndex, setHoveredIndex] = useState(null);
  const prefersReducedMotion = useReducedMotion();

  const handleClick = () => {
    haptics.light();
    playClickSound();
  };

  return (
    <>
      {/* Mobile View - Grid Layout */}
      <div className="block md:hidden">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="px-4 overflow-x-hidden"
        >
          <div className="grid grid-cols-3 gap-2 bg-gradient-to-br from-orange-500/10 via-white/5 to-purple-500/10 backdrop-blur-xl rounded-3xl p-3 border border-white/20 shadow-xl max-w-full">
            {stats.map((stat, index) => {
              const isActive = stat.isActive;
              
              return (
                <motion.div
                  key={index}
                  onClick={() => {
                    handleClick();
                    if (stat.onClick) {
                      stat.onClick();
                    } else if (stat.pageName) {
                      navigate(createPageUrl(stat.pageName));
                    }
                  }}
                  whileTap={prefersReducedMotion ? {} : { scale: 0.95 }}
                  className="relative cursor-pointer flex flex-col items-center gap-1.5 p-2 rounded-2xl bg-white/5 active:bg-white/10 transition-colors min-w-0"
                  >
                  {/* Glow Effect */}
                  {isActive && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 0.4, scale: 1.2 }}
                      className="absolute inset-0 rounded-2xl blur-xl -z-10"
                      style={{ 
                        background: `radial-gradient(circle, ${stat.glowColor} 0%, transparent 70%)`
                      }}
                    />
                  )}
                  
                  {/* Icon Container */}
                  <motion.div
                    className="w-9 h-9 rounded-xl flex items-center justify-center relative overflow-hidden flex-shrink-0"
                    style={{
                      background: `linear-gradient(135deg, ${stat.gradientFrom} 0%, ${stat.gradientTo} 100%)`,
                      boxShadow: isActive 
                        ? `0 8px 24px ${stat.glowColor}50`
                        : '0 4px 12px rgba(0,0,0,0.3)'
                    }}
                    animate={isActive && !prefersReducedMotion ? {
                      boxShadow: [
                        `0 4px 12px ${stat.glowColor}40`,
                        `0 4px 20px ${stat.glowColor}60`,
                        `0 4px 12px ${stat.glowColor}40`
                      ]
                    } : {}}
                  >
                    <motion.div
                      animate={isActive && !prefersReducedMotion ? { scale: [1, 1.1, 1] } : {}}
                      transition={{ duration: 1, repeat: Infinity }}
                    >
                      <stat.icon className="w-5 h-5 text-white" />
                    </motion.div>
                  </motion.div>

                  {/* Label */}
                  <div className="text-center min-w-0 w-full">
                    <p className="text-[10px] font-medium text-white/90 leading-tight truncate">{stat.title.split(' ')[0]}</p>
                    <p className="text-[11px] font-bold text-orange-400 truncate">{stat.value}</p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </motion.div>
      </div>

      {/* Desktop View - Original Dock */}
      <div className="hidden md:block">
        <div className="relative flex justify-center items-end py-8 px-4 pb-4">
          <div className="overflow-visible">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="relative pt-20"
            >
              <div className="relative flex items-end gap-2 px-6 py-4 bg-gradient-to-b from-white/10 to-white/5 backdrop-blur-2xl rounded-[28px] border border-white/20 shadow-2xl">
            {stats.map((stat, index) => {
            const isHovered = hoveredIndex === index;
            const distance = hoveredIndex !== null ? Math.abs(hoveredIndex - index) : 0;
            const scale = prefersReducedMotion ? 1 : (isHovered ? 1.8 : distance === 1 ? 1.3 : distance === 2 ? 1.15 : 1);
            
            return (
              <motion.div
                key={index}
                onMouseEnter={() => setHoveredIndex(index)}
                onMouseLeave={() => setHoveredIndex(null)}
                onClick={() => {
                  handleClick();
                  if (stat.onClick) {
                    stat.onClick();
                  } else if (stat.pageName) {
                    navigate(createPageUrl(stat.pageName));
                  }
                }}
                animate={{ 
                  scale,
                  y: prefersReducedMotion ? 0 : (isHovered ? -12 : 0)
                }}
                transition={{ 
                  type: "spring", 
                  stiffness: 400, 
                  damping: 25
                }}
                className="relative cursor-pointer flex flex-col items-center"
              >
                {/* Tooltip Label - appears above icon */}
                {isHovered && (
                  <motion.div
                    initial={{ opacity: 0, y: 5, scale: 0.9 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 5, scale: 0.9 }}
                    transition={{ duration: 0.15 }}
                    className="absolute bottom-full mb-2 whitespace-nowrap"
                  >
                    <div className="bg-black/90 backdrop-blur-md border border-white/30 rounded-lg px-3 py-1.5 shadow-2xl">
                      <p className="text-xs font-medium text-white">{stat.title}</p>
                      <p className="text-sm font-bold text-white text-center">{stat.value}</p>
                    </div>
                  </motion.div>
                )}

                {/* Glow Effect */}
                {(isHovered || stat.isActive) && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: stat.isActive ? 0.5 : 0.3, scale: 1.2 }}
                    className="absolute inset-0 rounded-2xl blur-xl -z-10"
                    style={{ 
                      background: `radial-gradient(circle, ${stat.glowColor} 0%, transparent 70%)`
                    }}
                  />
                )}
                
                {/* Icon Container */}
                <motion.div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center relative overflow-hidden"
                  style={{
                    background: isHovered 
                      ? `linear-gradient(135deg, ${stat.gradientFrom} 0%, ${stat.gradientTo} 100%)`
                      : `linear-gradient(135deg, ${stat.gradientFrom}95 0%, ${stat.gradientTo}95 100%)`,
                    boxShadow: isHovered 
                      ? `0 12px 32px ${stat.glowColor}40, 0 0 0 1px ${stat.glowColor}30`
                      : '0 4px 12px rgba(0,0,0,0.4)'
                  }}
                  transition={{ duration: 0.2 }}
                  animate={stat.isActive ? {
                    boxShadow: [
                      `0 4px 12px ${stat.glowColor}40`,
                      `0 4px 20px ${stat.glowColor}60`,
                      `0 4px 12px ${stat.glowColor}40`
                    ]
                  } : {}}
                >
                  <motion.div
                    animate={!prefersReducedMotion ? (isHovered ? { rotate: [0, -8, 8, 0] } : stat.isActive ? { scale: [1, 1.1, 1] } : {}) : {}}
                    transition={stat.isActive ? { duration: 1, repeat: Infinity } : { duration: 0.4 }}
                  >
                    <stat.icon className="w-6 h-6 text-white" />
                  </motion.div>
                  
                  {/* Timer countdown overlay */}
                  {stat.isActive && (
                    <motion.div
                      className="absolute -bottom-2 left-1/2 -translate-x-1/2 text-white font-mono text-[10px] font-bold bg-black/80 px-1.5 py-0.5 rounded"
                      animate={{ opacity: [1, 0.7, 1] }}
                      transition={{ duration: 1, repeat: Infinity }}
                    >
                      {stat.value}
                    </motion.div>
                  )}
                </motion.div>
              </motion.div>
            );
          })}
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </>
  );
}