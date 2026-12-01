import React from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Pencil, Trash2 } from 'lucide-react';
import { format } from 'date-fns';

export default function TransactionList({ transactions, onEdit, onDelete }) {
  const grouped = transactions.reduce((acc, t) => {
    const month = format(new Date(t.date), 'MMMM yyyy');
    if (!acc[month]) acc[month] = [];
    acc[month].push(t);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      {Object.entries(grouped).map(([month, items]) => (
        <div key={month}>
          <h3 className="text-sm font-medium text-gray-400 mb-3">{month}</h3>
          <div className="space-y-2">
            {items.map((transaction, index) => (
              <motion.div
                key={transaction.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.03 }}
                className="flex items-center justify-between p-4 bg-white/[0.03] border border-white/10 rounded-xl hover:border-white/20 transition-colors group"
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${transaction.type === 'income' ? 'bg-green-500/20' : 'bg-red-500/20'}`}>
                    {transaction.type === 'income' 
                      ? <TrendingUp className="w-4 h-4 text-green-400" />
                      : <TrendingDown className="w-4 h-4 text-red-400" />
                    }
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white">
                      {transaction.description || transaction.category}
                    </p>
                    <p className="text-xs text-gray-500 capitalize">
                      {transaction.category} • {format(new Date(transaction.date), 'MMM d')}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center gap-3">
                  <span className={`font-semibold ${transaction.type === 'income' ? 'text-green-400' : 'text-red-400'}`}>
                    {transaction.type === 'income' ? '+' : '-'}{transaction.amount?.toLocaleString()} Ft
                  </span>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => onEdit(transaction)}
                      className="p-1.5 hover:bg-white/10 rounded-lg transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5 text-gray-400" />
                    </button>
                    <button
                      onClick={() => onDelete(transaction.id)}
                      className="p-1.5 hover:bg-red-500/20 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-red-400" />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}