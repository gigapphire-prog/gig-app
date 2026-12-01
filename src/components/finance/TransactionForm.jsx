import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { CurrencySelector } from '@/components/common/CurrencySelector';

const incomeCategories = ['salary', 'freelance', 'investment', 'gift', 'other'];
const expenseCategories = ['food', 'transport', 'entertainment', 'shopping', 'bills', 'health', 'travel', 'education', 'savings', 'other'];

export default function TransactionForm({ transaction, onSave, onClose, defaultType = 'expense' }) {
  const [formData, setFormData] = useState({
    type: defaultType,
    amount: '',
    currency: localStorage.getItem('app_currency') || 'USD',
    category: 'other',
    description: '',
    date: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    if (transaction) {
      setFormData({
        type: transaction.type || 'expense',
        amount: transaction.amount || '',
        currency: transaction.currency || localStorage.getItem('app_currency') || 'USD',
        category: transaction.category || 'other',
        description: transaction.description || '',
        date: transaction.date || new Date().toISOString().split('T')[0]
      });
    }
  }, [transaction]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      ...formData,
      amount: parseFloat(formData.amount)
    });
  };

  const categories = formData.type === 'income' ? incomeCategories : expenseCategories;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="bg-[#111] border border-white/10 rounded-2xl w-full max-w-md"
          onClick={e => e.stopPropagation()}
        >
          <div className="flex items-center justify-between p-6 border-b border-white/10">
            <h2 className="text-xl font-semibold text-white">
              {transaction ? 'Edit Transaction' : 'Add Transaction'}
            </h2>
            <button 
              onClick={onClose}
              className="p-2 hover:bg-white/10 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-gray-400" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            <div>
              <Label className="text-gray-300">Type</Label>
              <div className="flex gap-2 mt-1.5">
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, type: 'income', category: 'other' })}
                  className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    formData.type === 'income' 
                      ? 'bg-green-500/20 text-green-400 border border-green-500/30' 
                      : 'bg-white/5 text-gray-400 border border-white/10 hover:bg-white/10'
                  }`}
                >
                  Income
                </button>
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, type: 'expense', category: 'other' })}
                  className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    formData.type === 'expense' 
                      ? 'bg-red-500/20 text-red-400 border border-red-500/30' 
                      : 'bg-white/5 text-gray-400 border border-white/10 hover:bg-white/10'
                  }`}
                >
                  Expense
                </button>
              </div>
            </div>

            <div>
              <Label className="text-gray-300">Amount</Label>
              <div className="grid grid-cols-3 gap-2 mt-1.5">
                <div className="col-span-2">
                  <Input
                    type="number"
                    value={formData.amount}
                    onChange={e => setFormData({ ...formData, amount: e.target.value })}
                    placeholder="0"
                    className="bg-white/5 border-white/10 text-white text-lg"
                    required
                  />
                </div>
                <CurrencySelector
                  value={formData.currency}
                  onChange={(v) => setFormData({ ...formData, currency: v })}
                  className="bg-white/5 border-white/10 text-white"
                />
              </div>
            </div>

            <div>
              <Label className="text-gray-300">Category</Label>
              <Select 
                value={formData.category} 
                onValueChange={v => setFormData({ ...formData, category: v })}
              >
                <SelectTrigger className="bg-white/5 border-white/10 text-white mt-1.5">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#1a1a1a] border-white/10">
                  {categories.map(cat => (
                    <SelectItem key={cat} value={cat} className="capitalize">{cat}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-gray-300">Description</Label>
              <Input
                value={formData.description}
                onChange={e => setFormData({ ...formData, description: e.target.value })}
                placeholder="What was this for?"
                className="bg-white/5 border-white/10 text-white mt-1.5"
              />
            </div>

            <div>
              <Label className="text-gray-300">Date</Label>
              <Input
                type="date"
                value={formData.date}
                onChange={e => setFormData({ ...formData, date: e.target.value })}
                className="bg-white/5 border-white/10 text-white mt-1.5"
                required
              />
            </div>

            <div className="flex gap-3 pt-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={onClose}
                className="flex-1 border-white/10 text-gray-300 hover:bg-white/5"
              >
                Cancel
              </Button>
              <Button 
                type="submit"
                className={`flex-1 text-white ${
                  formData.type === 'income' 
                    ? 'bg-green-500 hover:bg-green-600' 
                    : 'bg-orange-500 hover:bg-orange-600'
                }`}
              >
                {transaction ? 'Update' : 'Add Transaction'}
              </Button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}