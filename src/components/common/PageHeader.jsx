import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { ArrowLeft } from 'lucide-react';

export default function PageHeader({ title, subtitle, icon: Icon, showBack = true }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="mb-6 md:mb-8 pt-12 md:pt-0"
    >
      {showBack && (
        <Link 
          to={createPageUrl('Home')} 
          className="inline-flex items-center gap-2 text-gray-400 hover:text-orange-500 transition-colors mb-4 md:mb-6 group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          <span className="text-xs md:text-sm">Back to Dashboard</span>
        </Link>
      )}
      
      <div className="flex items-center gap-3 md:gap-4">
        {Icon && (
          <div className="p-2 md:p-3 bg-orange-500/10 rounded-xl md:rounded-2xl">
            <Icon className="w-6 h-6 md:w-8 md:h-8 text-orange-500" />
          </div>
        )}
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">{title}</h1>
          {subtitle && (
            <p className="text-sm md:text-base text-gray-400 mt-1">{subtitle}</p>
          )}
        </div>
      </div>
    </motion.div>
  );
}