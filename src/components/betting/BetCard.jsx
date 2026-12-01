import React from 'react';
import { motion } from 'framer-motion';
import { Trophy, X as XIcon, Pencil, Trash2, Clock } from 'lucide-react';
import { format } from 'date-fns';

const riskColors = {
  low: 'bg-green-500/20 text-green-400',
  medium: 'bg-orange-500/20 text-orange-400',
  high: 'bg-red-500/20 text-red-400'
};

export default function BetCard({ bet, onEdit, onDelete, delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      className="flex items-center gap-4 p-4 bg-white/[0.03] border border-white/10 rounded-xl hover:border-orange-500/30 transition-all duration-300 group"
    >
      <div className={`p-2.5 rounded-xl ${
        bet.result === 'win' ? 'bg-green-500/20' : 
        bet.result === 'loss' ? 'bg-red-500/20' :
        bet.result === 'pending' ? 'bg-gray-500/20' : 'bg-gray-500/20'
      }`}>
        {bet.result === 'win' ? (
          <Trophy className="w-5 h-5 text-green-400" />
        ) : bet.result === 'loss' ? (
          <XIcon className="w-5 h-5 text-red-400" />
        ) : (
          <Clock className="w-5 h-5 text-gray-400" />
        )}
      </div>

      <div className="flex-1">
        <div className="flex items-center gap-2 mb-1">
          <h3 className="text-base font-semibold text-white">{bet.sport}</h3>
          <span className={`px-2 py-0.5 rounded-md text-xs font-medium ${riskColors[bet.risk_level]}`}>
            {bet.risk_level.toUpperCase()}
          </span>
        </div>
        <p className="text-sm text-gray-400 mb-1">{bet.event}</p>
        <div className="flex items-center gap-4 text-sm text-gray-500">
          <span>Odds: {bet.odds}</span>
          <span>Stake: {bet.stake}</span>
          {bet.bet_type && <span>{bet.bet_type}</span>}
          <span>{format(new Date(bet.date), 'MMM d, yyyy')}</span>
        </div>
      </div>

      <div className={`text-right font-semibold ${
        bet.profit_loss > 0 ? 'text-green-400' : 
        bet.profit_loss < 0 ? 'text-red-400' : 'text-gray-400'
      }`}>
        {bet.profit_loss > 0 ? '+' : ''}{bet.profit_loss?.toFixed(2)}
      </div>

      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={() => onEdit(bet)}
          className="p-1.5 hover:bg-white/10 rounded-lg transition-colors"
        >
          <Pencil className="w-4 h-4 text-gray-400" />
        </button>
        <button
          onClick={() => onDelete(bet.id)}
          className="p-1.5 hover:bg-red-500/20 rounded-lg transition-colors"
        >
          <Trash2 className="w-4 h-4 text-red-400" />
        </button>
      </div>
    </motion.div>
  );
}