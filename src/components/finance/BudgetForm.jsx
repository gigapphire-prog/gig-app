import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X, PiggyBank } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function BudgetForm({ budget, onSave, onClose }) {
  const [formData, setFormData] = useState(budget || {
    category: 'food',
    monthly_limit: '',
    currency: 'HUF',
    alert_threshold: 80,
    active: true
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      ...formData,
      monthly_limit: parseFloat(formData.monthly_limit),
      alert_threshold: parseFloat(formData.alert_threshold)
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-[#1a1a1a] border border-orange-500/30 rounded-2xl p-6 max-w-md w-full shadow-2xl"
      >
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-orange-500/20 rounded-lg">
              <PiggyBank className="w-5 h-5 text-orange-400" />
            </div>
            <h2 className="text-xl font-semibold text-white">
              {budget ? 'Edit Budget' : 'Create Budget'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label className="text-gray-300">Category</Label>
            <Select value={formData.category} onValueChange={(value) => setFormData({...formData, category: value})}>
              <SelectTrigger className="bg-white/5 border-white/10 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="food">🍔 Food</SelectItem>
                <SelectItem value="transport">🚗 Transport</SelectItem>
                <SelectItem value="entertainment">🎮 Entertainment</SelectItem>
                <SelectItem value="shopping">🛍️ Shopping</SelectItem>
                <SelectItem value="bills">📄 Bills</SelectItem>
                <SelectItem value="health">⚕️ Health</SelectItem>
                <SelectItem value="travel">✈️ Travel</SelectItem>
                <SelectItem value="education">📚 Education</SelectItem>
                <SelectItem value="other">📦 Other</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-gray-300">Monthly Limit</Label>
            <Input
              type="number"
              value={formData.monthly_limit}
              onChange={(e) => setFormData({...formData, monthly_limit: e.target.value})}
              placeholder="50000"
              className="bg-white/5 border-white/10 text-white"
              required
            />
          </div>

          <div>
            <Label className="text-gray-300">Currency</Label>
            <Select value={formData.currency} onValueChange={(value) => setFormData({...formData, currency: value})}>
              <SelectTrigger className="bg-white/5 border-white/10 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="USD">USD</SelectItem>
                <SelectItem value="EUR">EUR</SelectItem>
                <SelectItem value="HUF">HUF</SelectItem>
                <SelectItem value="GBP">GBP</SelectItem>
                <SelectItem value="CNY">CNY</SelectItem>
                <SelectItem value="JPY">JPY</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-gray-300">Alert Threshold (%)</Label>
            <Input
              type="number"
              min="0"
              max="100"
              value={formData.alert_threshold}
              onChange={(e) => setFormData({...formData, alert_threshold: e.target.value})}
              placeholder="80"
              className="bg-white/5 border-white/10 text-white"
            />
            <p className="text-xs text-gray-500 mt-1">Get notified at this percentage</p>
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1 border-white/10 text-white hover:bg-white/5"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1 bg-orange-500 hover:bg-orange-600 text-white"
            >
              {budget ? 'Update' : 'Create'} Budget
            </Button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}