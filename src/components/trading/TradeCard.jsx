import React from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Pencil, Trash2 } from 'lucide-react';
import { format } from 'date-fns';

export default function TradeCard({ trade, onEdit, onDelete, delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      className="flex items-center gap-4 p-4 bg-white/[0.03] border border-white/10 rounded-xl hover:border-orange-500/30 transition-all duration-300 group"
    >
      <div className={`p-2.5 rounded-xl ${
        trade.status === 'win' ? 'bg-green-500/20' : 
        trade.status === 'loss' ? 'bg-red-500/20' : 'bg-gray-500/20'
      }`}>
        {trade.direction === 'long' ? (
          <TrendingUp className={`w-5 h-5 ${
            trade.status === 'win' ? 'text-green-400' : 
            trade.status === 'loss' ? 'text-red-400' : 'text-gray-400'
          }`} />
        ) : (
          <TrendingDown className={`w-5 h-5 ${
            trade.status === 'win' ? 'text-green-400' : 
            trade.status === 'loss' ? 'text-red-400' : 'text-gray-400'
          }`} />
        )}
      </div>

      <div className="flex-1">
        <div className="flex items-center gap-2 mb-1">
          <h3 className="text-base font-semibold text-white">{trade.instrument}</h3>
          <span className={`px-2 py-0.5 rounded-md text-xs font-medium ${
            trade.direction === 'long' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
          }`}>
            {trade.direction.toUpperCase()}
          </span>
          {trade.strategy && (
            <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-orange-500/20 text-orange-400">
              {trade.strategy}
            </span>
          )}
        </div>
        <div className="flex items-center gap-4 text-sm text-gray-500">
          <span>Entry: {trade.entry_price}</span>
          {trade.exit_price > 0 && <span>Exit: {trade.exit_price}</span>}
          <span>Size: {trade.position_size}</span>
          <span>{format(new Date(trade.date), 'MMM d, yyyy HH:mm')}</span>
        </div>
      </div>

      <div className={`text-right font-semibold ${
        trade.profit_loss > 0 ? 'text-green-400' : 
        trade.profit_loss < 0 ? 'text-red-400' : 'text-gray-400'
      }`}>
        {trade.profit_loss > 0 ? '+' : ''}{trade.profit_loss?.toFixed(2)}
      </div>

      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={() => onEdit(trade)}
          className="p-1.5 hover:bg-white/10 rounded-lg transition-colors"
        >
          <Pencil className="w-4 h-4 text-gray-400" />
        </button>
        <button
          onClick={() => onDelete(trade.id)}
          className="p-1.5 hover:bg-red-500/20 rounded-lg transition-colors"
        >
          <Trash2 className="w-4 h-4 text-red-400" />
        </button>
      </div>
    </motion.div>
  );
}